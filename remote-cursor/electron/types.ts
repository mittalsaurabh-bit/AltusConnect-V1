export interface SSHConnectionConfig {
  id?: string
  name: string
  host: string
  port: number
  username: string
  authMethod: 'privateKey' | 'password'
  privateKey?: string
  passphrase?: string
  password?: string
  remotePath: string
}

export interface RemoteFileEntry {
  name: string
  path: string
  type: 'file' | 'directory'
  size?: number
}

export interface SSHConnectionStatus {
  connected: boolean
  host?: string
  username?: string
  remotePath?: string
  error?: string
}

export interface CommandResult {
  stdout: string
  stderr: string
  code: number
}

export interface AIProviderConfig {
  provider: 'openai' | 'anthropic' | 'custom'
  apiKey: string
  model: string
  baseUrl?: string
}

export interface AgentMessage {
  role: 'user' | 'assistant' | 'tool'
  content: string
  toolName?: string
  toolCallId?: string
}

export interface AgentStep {
  type: 'thinking' | 'tool_call' | 'tool_result' | 'message' | 'error' | 'done'
  content: string
  toolName?: string
  path?: string
}

export interface OpenTab {
  path: string
  name: string
  content: string
  isDirty: boolean
}

export interface RemoteCursorAPI {
  ssh: {
    connect: (config: SSHConnectionConfig) => Promise<SSHConnectionStatus>
    disconnect: () => Promise<void>
    getStatus: () => Promise<SSHConnectionStatus>
    listDir: (path?: string) => Promise<RemoteFileEntry[]>
    readFile: (path: string) => Promise<string>
    writeFile: (path: string, content: string) => Promise<void>
    mkdir: (path: string) => Promise<void>
    delete: (path: string) => Promise<void>
    exec: (command: string, cwd?: string) => Promise<CommandResult>
    startShell: () => Promise<number>
    shellWrite: (sessionId: number, data: string) => void
    shellResize: (sessionId: number, cols: number, rows: number) => void
    onShellData: (callback: (sessionId: number, data: string) => void) => () => void
    onShellClose: (callback: (sessionId: number) => void) => () => void
    onDisconnected: (callback: () => void) => () => void
    onAutoReconnected: (callback: (status: SSHConnectionStatus) => void) => () => void
  }
  settings: {
    getConnections: () => Promise<SSHConnectionConfig[]>
    saveConnection: (config: SSHConnectionConfig) => Promise<SSHConnectionConfig[]>
    deleteConnection: (id: string) => Promise<SSHConnectionConfig[]>
    getAIConfig: () => Promise<AIProviderConfig | null>
    saveAIConfig: (config: AIProviderConfig) => Promise<void>
    pickKeyFile: () => Promise<string | null>
  }
  agent: {
    run: (prompt: string, context?: { openFiles?: string[]; cwd?: string }) => Promise<void>
    stop: () => Promise<void>
    onStep: (callback: (step: AgentStep) => void) => () => void
  }
  window: {
    minimize: () => void
    maximize: () => void
    close: () => void
  }
}

declare global {
  interface Window {
    remoteCursor: RemoteCursorAPI
  }
}

export {}
