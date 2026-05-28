import OpenAI from 'openai'
import { BrowserWindow } from 'electron'
import { sshManager } from './ssh-manager'
import type { AgentStep, AIProviderConfig } from './types'

const TOOLS: OpenAI.Chat.Completions.ChatCompletionTool[] = [
  {
    type: 'function',
    function: {
      name: 'list_directory',
      description: 'List files and directories at a path on the VPS',
      parameters: {
        type: 'object',
        properties: {
          path: { type: 'string', description: 'Directory path (absolute or relative to project root)' }
        }
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'read_file',
      description: 'Read the contents of a file on the VPS',
      parameters: {
        type: 'object',
        properties: {
          path: { type: 'string', description: 'File path to read' }
        },
        required: ['path']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'write_file',
      description: 'Create or overwrite a file on the VPS',
      parameters: {
        type: 'object',
        properties: {
          path: { type: 'string', description: 'File path to write' },
          content: { type: 'string', description: 'Full file content' }
        },
        required: ['path', 'content']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'edit_file',
      description: 'Replace a unique string in a file with new content',
      parameters: {
        type: 'object',
        properties: {
          path: { type: 'string', description: 'File path to edit' },
          old_string: { type: 'string', description: 'Exact text to find (must be unique in file)' },
          new_string: { type: 'string', description: 'Replacement text' }
        },
        required: ['path', 'old_string', 'new_string']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'run_command',
      description: 'Run a shell command on the VPS and return stdout/stderr',
      parameters: {
        type: 'object',
        properties: {
          command: { type: 'string', description: 'Shell command to execute' },
          cwd: { type: 'string', description: 'Optional working directory' }
        },
        required: ['command']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'grep_files',
      description: 'Search for a pattern in files under a directory',
      parameters: {
        type: 'object',
        properties: {
          pattern: { type: 'string', description: 'Search pattern (regex)' },
          path: { type: 'string', description: 'Directory to search in' },
          file_glob: { type: 'string', description: 'Optional file glob, e.g. *.py' }
        },
        required: ['pattern', 'path']
      }
    }
  }
]

const SYSTEM_PROMPT = `You are an expert coding agent operating on a remote VPS via SSH.
You can read, write, and edit files, run shell commands, and search the codebase.
Work step by step: explore the project, make focused changes, and verify with commands when useful.
Always use absolute or project-relative paths. Prefer minimal, correct diffs over rewriting entire files.
When editing, use edit_file for small changes and write_file for new files or full rewrites.
Report what you did clearly when finished.`

function buildDiffPreview(path: string, beforeContent: string, afterContent: string): string {
  const before = beforeContent.split('\n')
  const after = afterContent.split('\n')
  const maxLines = Math.max(before.length, after.length)
  const lines: string[] = []

  lines.push(`--- ${path} (before)`)
  lines.push(`+++ ${path} (after)`)

  for (let i = 0; i < maxLines; i++) {
    const left = before[i]
    const right = after[i]
    if (left === right) {
      if (left !== undefined && lines.length < 160) lines.push(` ${left}`)
      continue
    }
    if (left !== undefined) lines.push(`-${left}`)
    if (right !== undefined) lines.push(`+${right}`)
    if (lines.length > 260) {
      lines.push('... diff truncated ...')
      break
    }
  }

  return `\n\`\`\`diff\n${lines.join('\n')}\n\`\`\``
}


export class CodingAgent {
  private aborted = false
  private running = false

  isRunning(): boolean {
    return this.running
  }

  stop(): void {
    this.aborted = true
  }

  private emit(window: BrowserWindow, step: AgentStep): void {
    window.webContents.send('agent:step', step)
  }

  private async executeTool(name: string, args: Record<string, unknown>): Promise<string> {
    try {
      switch (name) {
        case 'list_directory': {
          const entries = await sshManager.listDir(args.path as string | undefined)
          return JSON.stringify(
            entries.map((e) => ({ name: e.name, type: e.type, path: e.path })),
            null,
            2
          )
        }
        case 'read_file': {
          const content = await sshManager.readFile(args.path as string)
          const lines = content.split('\n')
          if (lines.length > 500) {
            return lines.slice(0, 500).join('\n') + `\n... (${lines.length - 500} more lines truncated)`
          }
          return content
        }
        case 'write_file': {
          const filePath = args.path as string
          const nextContent = args.content as string
          let prevContent = ''
          try {
            prevContent = await sshManager.readFile(filePath)
          } catch {
            prevContent = ''
          }
          await sshManager.writeFile(filePath, nextContent)
          const diff = buildDiffPreview(filePath, prevContent, nextContent)
          return `Successfully wrote ${args.path}${diff}`
        }
        case 'edit_file': {
          const filePath = args.path as string
          const oldStr = args.old_string as string
          const newStr = args.new_string as string
          const content = await sshManager.readFile(filePath)
          const count = content.split(oldStr).length - 1
          if (count === 0) {
            return `Error: old_string not found in ${filePath}`
          }
          if (count > 1) {
            return `Error: old_string found ${count} times — must be unique`
          }
          const updated = content.replace(oldStr, newStr)
          await sshManager.writeFile(filePath, updated)
          const diff = buildDiffPreview(filePath, content, updated)
          return `Successfully edited ${filePath}${diff}`
        }
        case 'run_command': {
          const result = await sshManager.exec(args.command as string, args.cwd as string | undefined)
          const output = [
            result.stdout && `stdout:\n${result.stdout}`,
            result.stderr && `stderr:\n${result.stderr}`,
            `exit code: ${result.code}`
          ]
            .filter(Boolean)
            .join('\n')
          return output || '(no output)'
        }
        case 'grep_files': {
          const pattern = args.pattern as string
          const searchPath = args.path as string
          const glob = (args.file_glob as string) || '*'
          const cmd = `grep -rn --include="${glob}" -E ${JSON.stringify(pattern)} ${JSON.stringify(searchPath)} 2>/dev/null | head -100`
          const result = await sshManager.exec(cmd)
          return result.stdout || '(no matches)'
        }
        default:
          return `Unknown tool: ${name}`
      }
    } catch (err) {
      return `Error: ${err instanceof Error ? err.message : String(err)}`
    }
  }

  async run(
    window: BrowserWindow,
    config: AIProviderConfig,
    prompt: string,
    context?: { openFiles?: string[]; cwd?: string }
  ): Promise<void> {
    if (this.running) {
      throw new Error('Agent is already running')
    }

    this.aborted = false
    this.running = true

    const client = new OpenAI({
      apiKey: config.apiKey,
      baseURL: config.baseUrl || undefined
    })

    const contextNote = context?.openFiles?.length
      ? `\n\nOpen files: ${context.openFiles.join(', ')}`
      : ''
    const cwdNote = context?.cwd ? `\nWorking directory: ${context.cwd}` : ''
    const remotePath = sshManager.getConfig()?.remotePath || '/'

    const messages: OpenAI.Chat.Completions.ChatCompletionMessageParam[] = [
      {
        role: 'system',
        content: `${SYSTEM_PROMPT}\n\nProject root on VPS: ${remotePath}${cwdNote}${contextNote}`
      },
      { role: 'user', content: prompt }
    ]

    try {
      for (let iteration = 0; iteration < 25; iteration++) {
        if (this.aborted) {
          this.emit(window, { type: 'error', content: 'Agent stopped by user' })
          break
        }

        const response = await client.chat.completions.create({
          model: config.model,
          messages,
          tools: TOOLS,
          tool_choice: 'auto'
        })

        const choice = response.choices[0]
        if (!choice?.message) break

        const assistantMsg = choice.message
        messages.push(assistantMsg)

        if (assistantMsg.content) {
          this.emit(window, { type: 'message', content: assistantMsg.content })
        }

        const toolCalls = assistantMsg.tool_calls
        if (!toolCalls?.length) {
          this.emit(window, { type: 'done', content: 'Task complete' })
          break
        }

        for (const toolCall of toolCalls) {
          if (toolCall.type !== 'function') continue
          if (this.aborted) break

          const fnName = toolCall.function.name
          let fnArgs: Record<string, unknown> = {}
          try {
            fnArgs = JSON.parse(toolCall.function.arguments || '{}')
          } catch {
            fnArgs = {}
          }

          this.emit(window, {
            type: 'tool_call',
            content: JSON.stringify(fnArgs, null, 2),
            toolName: fnName
          })

          const result = await this.executeTool(fnName, fnArgs)

          this.emit(window, {
            type: 'tool_result',
            content: result.slice(0, 4000),
            toolName: fnName,
            path: typeof fnArgs.path === 'string' ? (fnArgs.path as string) : undefined
          })

          messages.push({
            role: 'tool',
            tool_call_id: toolCall.id,
            content: result
          })

          if (fnName === 'write_file' || fnName === 'edit_file') {
            window.webContents.send('files:changed', fnArgs.path)
          }
        }

        if (choice.finish_reason === 'stop' && !toolCalls?.length) {
          break
        }
      }
    } catch (err) {
      this.emit(window, {
        type: 'error',
        content: err instanceof Error ? err.message : String(err)
      })
    } finally {
      this.running = false
      this.emit(window, { type: 'done', content: '' })
    }
  }
}

export const codingAgent = new CodingAgent()
