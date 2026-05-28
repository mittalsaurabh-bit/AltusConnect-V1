import { contextBridge, ipcRenderer } from 'electron'
import type { RemoteCursorAPI } from '../types'

const api: RemoteCursorAPI = {
  ssh: {
    connect: (config) => ipcRenderer.invoke('ssh:connect', config),
    disconnect: () => ipcRenderer.invoke('ssh:disconnect'),
    getStatus: () => ipcRenderer.invoke('ssh:status'),
    listDir: (path) => ipcRenderer.invoke('ssh:listDir', path),
    readFile: (path) => ipcRenderer.invoke('ssh:readFile', path),
    writeFile: (path, content) => ipcRenderer.invoke('ssh:writeFile', path, content),
    mkdir: (path) => ipcRenderer.invoke('ssh:mkdir', path),
    delete: (path) => ipcRenderer.invoke('ssh:delete', path),
    exec: (command, cwd) => ipcRenderer.invoke('ssh:exec', command, cwd),
    startShell: () => ipcRenderer.invoke('ssh:startShell'),
    shellWrite: (sessionId, data) => ipcRenderer.send('ssh:shellWrite', sessionId, data),
    shellResize: (sessionId, cols, rows) => ipcRenderer.send('ssh:shellResize', sessionId, cols, rows),
    onShellData: (callback) => {
      const handler = (_: unknown, sessionId: number, data: string) => callback(sessionId, data)
      ipcRenderer.on('ssh:shellData', handler)
      return () => ipcRenderer.removeListener('ssh:shellData', handler)
    },
    onShellClose: (callback) => {
      const handler = (_: unknown, sessionId: number) => callback(sessionId)
      ipcRenderer.on('ssh:shellClose', handler)
      return () => ipcRenderer.removeListener('ssh:shellClose', handler)
    },
    onDisconnected: (callback) => {
      const handler = () => callback()
      ipcRenderer.on('ssh:disconnected', handler)
      return () => ipcRenderer.removeListener('ssh:disconnected', handler)
    },
    onAutoReconnected: (callback) => {
      const handler = (_: unknown, status: unknown) => callback(status as any)
      ipcRenderer.on('ssh:autoReconnected', handler)
      return () => ipcRenderer.removeListener('ssh:autoReconnected', handler)
    }
  },
  settings: {
    getConnections: () => ipcRenderer.invoke('settings:getConnections'),
    saveConnection: (config) => ipcRenderer.invoke('settings:saveConnection', config),
    deleteConnection: (id) => ipcRenderer.invoke('settings:deleteConnection', id),
    getAIConfig: () => ipcRenderer.invoke('settings:getAIConfig'),
    saveAIConfig: (config) => ipcRenderer.invoke('settings:saveAIConfig', config),
    pickKeyFile: () => ipcRenderer.invoke('settings:pickKeyFile')
  },
  agent: {
    run: (prompt, context) => ipcRenderer.invoke('agent:run', prompt, context),
    stop: () => ipcRenderer.invoke('agent:stop'),
    onStep: (callback) => {
      const handler = (_: unknown, step: Parameters<Parameters<RemoteCursorAPI['agent']['onStep']>[0]>[0]) =>
        callback(step)
      ipcRenderer.on('agent:step', handler)
      return () => ipcRenderer.removeListener('agent:step', handler)
    }
  },
  window: {
    minimize: () => ipcRenderer.send('window:minimize'),
    maximize: () => ipcRenderer.send('window:maximize'),
    close: () => ipcRenderer.send('window:close')
  }
}

contextBridge.exposeInMainWorld('remoteCursor', api)

// Notify renderer when agent modifies a file
ipcRenderer.on('files:changed', (_event, path: string) => {
  window.dispatchEvent(new CustomEvent('remote-file-changed', { detail: path }))
})
