import { useState, useEffect, useCallback } from 'react'
import { Wifi, WifiOff } from 'lucide-react'
import { TitleBar } from './components/TitleBar'
import { ActivityBar } from './components/ActivityBar'
import { Sidebar } from './components/Sidebar'
import { EditorPanel } from './components/EditorPanel'
import { TerminalPanel } from './components/TerminalPanel'
import { ChatPanel } from './components/ChatPanel'
import { ConnectionModal } from './components/ConnectionModal'
import { SettingsModal } from './components/SettingsModal'
import type { OpenTab, SSHConnectionStatus } from '../../electron/types'

export type View = 'explorer' | 'terminal' | 'chat' | 'settings'

export interface AppState {
  connection: SSHConnectionStatus
  activeView: View
  showConnectionModal: boolean
  showSettingsModal: boolean
  tabs: OpenTab[]
  activeTabPath: string | null
  bottomPanel: 'terminal' | 'none'
  chatOpen: boolean
}

export default function App() {
  const [connection, setConnection] = useState<SSHConnectionStatus>({ connected: false })
  const [activeView, setActiveView] = useState<View>('explorer')
  const [showConnectionModal, setShowConnectionModal] = useState(false)
  const [showSettingsModal, setShowSettingsModal] = useState(false)
  const [tabs, setTabs] = useState<OpenTab[]>([])
  const [activeTabPath, setActiveTabPath] = useState<string | null>(null)
  const [bottomPanel, setBottomPanel] = useState<'terminal' | 'none'>('terminal')
  const [chatOpen, setChatOpen] = useState(true)
  const [refreshKey, setRefreshKey] = useState(0)

  const refreshConnection = useCallback(async () => {
    const status = await window.remoteCursor.ssh.getStatus()
    setConnection(status)
  }, [])

  useEffect(() => {
    refreshConnection()
  }, [refreshConnection])


  useEffect(() => {
    const offDisconnected = window.remoteCursor.ssh.onDisconnected(() => {
      setConnection({ connected: false, error: 'Connection lost. Reconnecting...' })
      setRefreshKey((k) => k + 1)
    })
    const offAutoReconnected = window.remoteCursor.ssh.onAutoReconnected((status) => {
      setConnection({ connected: true, ...status })
      setRefreshKey((k) => k + 1)
    })
    return () => {
      offDisconnected()
      offAutoReconnected()
    }
  }, [])

  useEffect(() => {
    const handler = (e: Event) => {
      const path = (e as CustomEvent<string>).detail
      setRefreshKey((k) => k + 1)
      setTabs((prev) => {
        const tab = prev.find((t) => t.path === path)
        if (tab) {
          window.remoteCursor.ssh.readFile(path).then((content) => {
            setTabs((t) => t.map((x) => (x.path === path ? { ...x, content, isDirty: false } : x)))
          })
        }
        return prev
      })
    }
    window.addEventListener('remote-file-changed', handler)
    return () => window.removeEventListener('remote-file-changed', handler)
  }, [])

  const openFile = async (path: string, name: string) => {
    const existing = tabs.find((t) => t.path === path)
    if (existing) {
      setActiveTabPath(path)
      return
    }
    try {
      const content = await window.remoteCursor.ssh.readFile(path)
      setTabs((prev) => [...prev, { path, name, content, isDirty: false }])
      setActiveTabPath(path)
    } catch (err) {
      console.error('Failed to open file:', err)
    }
  }

  const closeTab = (path: string) => {
    setTabs((prev) => {
      const next = prev.filter((t) => t.path !== path)
      if (activeTabPath === path) {
        setActiveTabPath(next.length ? next[next.length - 1].path : null)
      }
      return next
    })
  }

  const updateTabContent = (path: string, content: string) => {
    setTabs((prev) =>
      prev.map((t) => (t.path === path ? { ...t, content, isDirty: true } : t))
    )
  }

  const saveTab = async (path: string) => {
    const tab = tabs.find((t) => t.path === path)
    if (!tab) return
    await window.remoteCursor.ssh.writeFile(path, tab.content)
    setTabs((prev) => prev.map((t) => (t.path === path ? { ...t, isDirty: false } : t)))
  }

  const handleViewChange = (view: View) => {
    if (view === 'settings') {
      setShowSettingsModal(true)
      return
    }
    if (view === 'chat') {
      setChatOpen((o) => !o)
      return
    }
    if (view === 'terminal') {
      setBottomPanel((p) => (p === 'terminal' ? 'none' : 'terminal'))
      return
    }
    setActiveView(view)
  }

  const activeTab = tabs.find((t) => t.path === activeTabPath) || null

  return (
    <div className="app-layout">
      <TitleBar
        connection={connection}
        onConnect={() => setShowConnectionModal(true)}
        onDisconnect={async () => {
          await window.remoteCursor.ssh.disconnect()
          setConnection({ connected: false })
          setTabs([])
          setActiveTabPath(null)
        }}
      />

      <div className="app-body">
        <ActivityBar
          activeView={activeView}
          chatOpen={chatOpen}
          terminalOpen={bottomPanel === 'terminal'}
          onViewChange={handleViewChange}
        />

        {connection.connected && activeView === 'explorer' && (
          <Sidebar
            key={refreshKey}
            remotePath={connection.remotePath || '/'}
            onOpenFile={openFile}
          />
        )}

        <div className="main-area">
          <EditorPanel
            tabs={tabs}
            activeTab={activeTab}
            activeTabPath={activeTabPath}
            connected={connection.connected}
            onSelectTab={setActiveTabPath}
            onCloseTab={closeTab}
            onChangeContent={updateTabContent}
            onSaveTab={saveTab}
            onConnect={() => setShowConnectionModal(true)}
          />

          {bottomPanel === 'terminal' && connection.connected && (
            <TerminalPanel />
          )}
        </div>

        {chatOpen && (
          <ChatPanel
            connected={connection.connected}
            openFiles={tabs.map((t) => t.path)}
            cwd={connection.remotePath}
            onOpenSettings={() => setShowSettingsModal(true)}
          />
        )}
      </div>

      <StatusBar connection={connection} activeTab={activeTab} />

      {showConnectionModal && (
        <ConnectionModal
          onClose={() => setShowConnectionModal(false)}
          onConnected={(status) => {
            setConnection(status)
            setShowConnectionModal(false)
            setRefreshKey((k) => k + 1)
          }}
        />
      )}

      {showSettingsModal && (
        <SettingsModal onClose={() => setShowSettingsModal(false)} />
      )}
    </div>
  )
}

function StatusBar({
  connection,
  activeTab
}: {
  connection: SSHConnectionStatus
  activeTab: OpenTab | null
}) {
  return (
    <div className="status-bar">
      <div className="status-left">
        {connection.connected ? (
          <>
            <Wifi size={12} />
            <span>{connection.username}@{connection.host}</span>
            <span className="status-sep">|</span>
            <span>{connection.remotePath}</span>
          </>
        ) : (
          <>
            <WifiOff size={12} />
            <span>Not connected</span>
          </>
        )}
      </div>
      <div className="status-right">
        {activeTab && (
          <>
            <span>{activeTab.name}</span>
            {activeTab.isDirty && <span className="status-dirty">●</span>}
          </>
        )}
      </div>

      <style>{`
        .status-bar {
          height: var(--statusbar-height);
          background: var(--accent);
          color: white;
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 0 12px;
          font-size: 11px;
          flex-shrink: 0;
        }
        .status-left, .status-right {
          display: flex;
          align-items: center;
          gap: 6px;
        }
        .status-sep { opacity: 0.5; }
        .status-dirty { color: #fff; }
        .main-area {
          flex: 1;
          display: flex;
          flex-direction: column;
          overflow: hidden;
          min-width: 0;
        }
      `}</style>
    </div>
  )
}
