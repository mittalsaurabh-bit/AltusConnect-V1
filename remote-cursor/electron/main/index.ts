import { app, BrowserWindow, ipcMain, dialog } from 'electron'
import { join } from 'path'
import { readFileSync } from 'fs'
import Store from 'electron-store'
import { sshManager } from '../ssh-manager'
import { codingAgent } from '../agent'
import type { AIProviderConfig, SSHConnectionConfig } from '../types'

const store = new Store<{
  connections: SSHConnectionConfig[]
  aiConfig: AIProviderConfig | null
  lastConnection: SSHConnectionConfig | null
  autoReconnect: boolean
}>({
  defaults: {
    connections: [],
    aiConfig: null,
    lastConnection: null,
    autoReconnect: true
  }
})

let mainWindow: BrowserWindow | null = null

function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1000,
    minHeight: 600,
    frame: false,
    titleBarStyle: 'hidden',
    backgroundColor: '#1e1e1e',
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    }
  })

  if (process.env.ELECTRON_RENDERER_URL) {
    mainWindow.loadURL(process.env.ELECTRON_RENDERER_URL)
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }

  mainWindow.on('closed', () => {
    mainWindow = null
  })
}

function registerIPC(): void {
  ipcMain.handle('ssh:connect', async (_, config: SSHConnectionConfig) => {
    try {
      await sshManager.connect(config)
      store.set('lastConnection', config)
      return {
        connected: true,
        host: config.host,
        username: config.username,
        remotePath: config.remotePath
      }
    } catch (err) {
      return {
        connected: false,
        error: err instanceof Error ? err.message : String(err)
      }
    }
  })

  ipcMain.handle('ssh:disconnect', async () => {
    await sshManager.disconnect()
  })

  ipcMain.handle('ssh:status', () => ({
    connected: sshManager.isConnected(),
    ...(sshManager.getConfig() || {})
  }))

  ipcMain.handle('ssh:listDir', async (_, path?: string) => {
    return sshManager.listDir(path)
  })

  ipcMain.handle('ssh:readFile', async (_, path: string) => {
    return sshManager.readFile(path)
  })

  ipcMain.handle('ssh:writeFile', async (_, path: string, content: string) => {
    await sshManager.writeFile(path, content)
  })

  ipcMain.handle('ssh:mkdir', async (_, path: string) => {
    await sshManager.mkdir(path)
  })

  ipcMain.handle('ssh:delete', async (_, path: string) => {
    await sshManager.delete(path)
  })

  ipcMain.handle('ssh:exec', async (_, command: string, cwd?: string) => {
    return sshManager.exec(command, cwd)
  })

  ipcMain.handle('ssh:startShell', async () => {
    return sshManager.startShell()
  })

  ipcMain.on('ssh:shellWrite', (_, sessionId: number, data: string) => {
    sshManager.shellWrite(sessionId, data)
  })

  ipcMain.on('ssh:shellResize', (_, sessionId: number, cols: number, rows: number) => {
    sshManager.shellResize(sessionId, cols, rows)
  })

  ipcMain.handle('settings:getConnections', () => store.get('connections'))

  ipcMain.handle('settings:saveConnection', (_, config: SSHConnectionConfig) => {
    const connections = store.get('connections')
    const id = config.id || `conn-${Date.now()}`
    const updated = { ...config, id }
    const idx = connections.findIndex((c) => c.id === id)
    if (idx >= 0) connections[idx] = updated
    else connections.push(updated)
    store.set('connections', connections)
    return connections
  })

  ipcMain.handle('settings:deleteConnection', (_, id: string) => {
    const connections = store.get('connections').filter((c) => c.id !== id)
    store.set('connections', connections)
    return connections
  })

  ipcMain.handle('settings:getAIConfig', () => store.get('aiConfig'))

  ipcMain.handle('settings:saveAIConfig', (_, config: AIProviderConfig) => {
    store.set('aiConfig', config)
  })

  ipcMain.handle('settings:pickKeyFile', async () => {
    const result = await dialog.showOpenDialog(mainWindow!, {
      properties: ['openFile'],
      filters: [{ name: 'SSH Keys', extensions: ['pem', 'key', 'pub', '*'] }]
    })
    if (result.canceled || !result.filePaths[0]) return null
    return readFileSync(result.filePaths[0], 'utf8')
  })

  ipcMain.handle('agent:run', async (_, prompt: string, context?: { openFiles?: string[]; cwd?: string }) => {
    const aiConfig = store.get('aiConfig')
    if (!aiConfig?.apiKey) {
      throw new Error('Configure your AI API key in Settings first')
    }
    if (!sshManager.isConnected()) {
      throw new Error('Connect to your VPS first')
    }
    if (!mainWindow) return
    await codingAgent.run(mainWindow, aiConfig, prompt, context)
  })

  ipcMain.handle('agent:stop', () => {
    codingAgent.stop()
  })

  ipcMain.on('window:minimize', () => mainWindow?.minimize())
  ipcMain.on('window:maximize', () => {
    if (mainWindow?.isMaximized()) mainWindow.unmaximize()
    else mainWindow?.maximize()
  })
  ipcMain.on('window:close', () => mainWindow?.close())
}


let reconnectTimer: NodeJS.Timeout | null = null

async function tryAutoReconnect(): Promise<void> {
  const autoReconnect = store.get('autoReconnect')
  const lastConnection = store.get('lastConnection')
  if (!autoReconnect || !lastConnection || sshManager.isConnected()) {
    return
  }

  try {
    await sshManager.connect(lastConnection)
    mainWindow?.webContents.send('ssh:autoReconnected', {
      host: lastConnection.host,
      username: lastConnection.username,
      remotePath: lastConnection.remotePath
    })
  } catch {
    // Retry a bit later on startup/network hiccups.
    reconnectTimer = setTimeout(() => {
      tryAutoReconnect().catch(() => undefined)
    }, 6000)
  }
}

app.whenReady().then(() => {
  sshManager.on('shellData', (sessionId: number, data: string) => {
    mainWindow?.webContents.send('ssh:shellData', sessionId, data)
  })
  sshManager.on('shellClose', (sessionId: number) => {
    mainWindow?.webContents.send('ssh:shellClose', sessionId)
  })
  sshManager.on('disconnected', () => {
    mainWindow?.webContents.send('ssh:disconnected')
    if (reconnectTimer) clearTimeout(reconnectTimer)
    reconnectTimer = setTimeout(() => {
      tryAutoReconnect().catch(() => undefined)
    }, 2000)
  })

  registerIPC()
  createWindow()
  tryAutoReconnect().catch(() => undefined)

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', async () => {
  if (reconnectTimer) clearTimeout(reconnectTimer)
  await sshManager.disconnect()
  if (process.platform !== 'darwin') app.quit()
})
