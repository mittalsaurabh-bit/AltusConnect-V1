import { Client, ConnectConfig } from 'ssh2'
import { EventEmitter } from 'events'
import type { CommandResult, RemoteFileEntry, SSHConnectionConfig } from './types'

interface ShellSession {
  id: number
  stream: import('ssh2').ClientChannel
}

export class SSHManager extends EventEmitter {
  private client: Client | null = null
  private sftp: import('ssh2').SFTPWrapper | null = null
  private config: SSHConnectionConfig | null = null
  private shellSessions = new Map<number, ShellSession>()
  private nextShellId = 1
  private connected = false

  isConnected(): boolean {
    return this.connected
  }

  getConfig(): SSHConnectionConfig | null {
    return this.config
  }

  async connect(config: SSHConnectionConfig): Promise<void> {
    if (this.connected) {
      await this.disconnect()
    }

    return new Promise((resolve, reject) => {
      const client = new Client()
      const connectConfig: ConnectConfig = {
        host: config.host,
        port: config.port || 22,
        username: config.username,
        readyTimeout: 20000
      }

      if (config.authMethod === 'privateKey' && config.privateKey) {
        connectConfig.privateKey = config.privateKey
        if (config.passphrase) {
          connectConfig.passphrase = config.passphrase
        }
      } else if (config.password) {
        connectConfig.password = config.password
      } else {
        reject(new Error('No authentication method provided'))
        return
      }

      client
        .on('ready', () => {
          client.sftp((err, sftp) => {
            if (err) {
              client.end()
              reject(err)
              return
            }
            this.client = client
            this.sftp = sftp
            this.config = config
            this.connected = true
            resolve()
          })
        })
        .on('error', (err) => {
          this.connected = false
          reject(err)
        })
        .on('close', () => {
          this.connected = false
          this.sftp = null
          this.client = null
          this.shellSessions.clear()
          this.emit('disconnected')
        })
        .connect(connectConfig)
    })
  }

  async disconnect(): Promise<void> {
    for (const session of this.shellSessions.values()) {
      session.stream.end()
    }
    this.shellSessions.clear()

    if (this.client) {
      this.client.end()
      this.client = null
    }
    this.sftp = null
    this.config = null
    this.connected = false
  }

  private ensureConnected(): void {
    if (!this.connected || !this.sftp || !this.client) {
      throw new Error('Not connected to VPS')
    }
  }

  private resolvePath(path: string): string {
    const base = this.config?.remotePath || '/'
    if (path.startsWith('/')) return path
    return `${base.replace(/\/$/, '')}/${path}`.replace(/\/+/g, '/')
  }

  async listDir(dirPath?: string): Promise<RemoteFileEntry[]> {
    this.ensureConnected()
    const target = this.resolvePath(dirPath || this.config!.remotePath)

    return new Promise((resolve, reject) => {
      this.sftp!.readdir(target, (err, list) => {
        if (err) {
          reject(err)
          return
        }

        const entries: RemoteFileEntry[] = list
          .filter((item) => !item.filename.startsWith('.'))
          .map((item) => ({
            name: item.filename,
            path: `${target}/${item.filename}`.replace(/\/+/g, '/'),
            type: item.attrs.isDirectory() ? 'directory' : 'file',
            size: item.attrs.size
          }))
          .sort((a, b) => {
            if (a.type !== b.type) return a.type === 'directory' ? -1 : 1
            return a.name.localeCompare(b.name)
          })

        resolve(entries)
      })
    })
  }

  async readFile(filePath: string): Promise<string> {
    this.ensureConnected()
    const target = this.resolvePath(filePath)

    return new Promise((resolve, reject) => {
      this.sftp!.readFile(target, 'utf8', (err, data) => {
        if (err) reject(err)
        else resolve(data as string)
      })
    })
  }

  async writeFile(filePath: string, content: string): Promise<void> {
    this.ensureConnected()
    const target = this.resolvePath(filePath)

    return new Promise((resolve, reject) => {
      this.sftp!.writeFile(target, content, 'utf8', (err) => {
        if (err) reject(err)
        else resolve()
      })
    })
  }

  async mkdir(dirPath: string): Promise<void> {
    this.ensureConnected()
    const target = this.resolvePath(dirPath)

    return new Promise((resolve, reject) => {
      this.sftp!.mkdir(target, (err) => {
        if (err) reject(err)
        else resolve()
      })
    })
  }

  async delete(targetPath: string): Promise<void> {
    this.ensureConnected()
    const target = this.resolvePath(targetPath)

    return new Promise((resolve, reject) => {
      this.sftp!.stat(target, (err, stats) => {
        if (err) {
          reject(err)
          return
        }

        if (stats.isDirectory()) {
          this.sftp!.rmdir(target, (rmdirErr) => {
            if (rmdirErr) reject(rmdirErr)
            else resolve()
          })
        } else {
          this.sftp!.unlink(target, (unlinkErr) => {
            if (unlinkErr) reject(unlinkErr)
            else resolve()
          })
        }
      })
    })
  }

  async exec(command: string, cwd?: string): Promise<CommandResult> {
    this.ensureConnected()
    const workDir = cwd ? this.resolvePath(cwd) : this.config!.remotePath
    const fullCommand = `cd ${JSON.stringify(workDir)} && ${command}`

    return new Promise((resolve, reject) => {
      this.client!.exec(fullCommand, (err, stream) => {
        if (err) {
          reject(err)
          return
        }

        let stdout = ''
        let stderr = ''

        stream
          .on('close', (code: number) => {
            resolve({ stdout, stderr, code: code ?? 0 })
          })
          .on('data', (data: Buffer) => {
            stdout += data.toString()
          })

        stream.stderr.on('data', (data: Buffer) => {
          stderr += data.toString()
        })
      })
    })
  }

  async startShell(): Promise<number> {
    this.ensureConnected()
    const sessionId = this.nextShellId++

    return new Promise((resolve, reject) => {
      this.client!.shell(
        {
          term: 'xterm-256color',
          cols: 120,
          rows: 30
        },
        (err, stream) => {
          if (err) {
            reject(err)
            return
          }

          const cdCommand = `cd ${JSON.stringify(this.config!.remotePath)} && exec $SHELL -l\n`
          stream.write(cdCommand)

          this.shellSessions.set(sessionId, { id: sessionId, stream })

          stream.on('data', (data: Buffer) => {
            this.emit('shellData', sessionId, data.toString())
          })

          stream.on('close', () => {
            this.shellSessions.delete(sessionId)
            this.emit('shellClose', sessionId)
          })

          resolve(sessionId)
        }
      )
    })
  }

  shellWrite(sessionId: number, data: string): void {
    const session = this.shellSessions.get(sessionId)
    if (session) {
      session.stream.write(data)
    }
  }

  shellResize(sessionId: number, cols: number, rows: number): void {
    const session = this.shellSessions.get(sessionId)
    if (session) {
      session.stream.setWindow(cols, rows, 0, 0)
    }
  }
}

export const sshManager = new SSHManager()
