import { Minus, Square, X, Wifi, WifiOff, Plug } from 'lucide-react'
import type { SSHConnectionStatus } from '../../electron/types'

interface TitleBarProps {
  connection: SSHConnectionStatus
  onConnect: () => void
  onDisconnect: () => void
}

export function TitleBar({ connection, onConnect, onDisconnect }: TitleBarProps) {
  return (
    <div className="title-bar">
      <div className="title-bar-drag">
        <div className="title-bar-brand">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
            <path d="M12 2L2 7l10 5 10-5-10-5z" fill="#a371f7" />
            <path d="M2 17l10 5 10-5M2 12l10 5 10-5" stroke="#a371f7" strokeWidth="2" fill="none" />
          </svg>
          <span>Remote Cursor</span>
        </div>
        <div className="title-bar-center">
          {connection.connected ? (
            <button className="connection-chip connected" onClick={onDisconnect}>
              <Wifi size={12} />
              {connection.username}@{connection.host}
            </button>
          ) : (
            <button className="connection-chip" onClick={onConnect}>
              <Plug size={12} />
              Connect to VPS
            </button>
          )}
        </div>
      </div>
      <div className="title-bar-controls">
        <button className="win-btn" onClick={() => window.remoteCursor.window.minimize()}>
          <Minus size={14} />
        </button>
        <button className="win-btn" onClick={() => window.remoteCursor.window.maximize()}>
          <Square size={12} />
        </button>
        <button className="win-btn close" onClick={() => window.remoteCursor.window.close()}>
          <X size={14} />
        </button>
      </div>

      <style>{`
        .title-bar {
          height: var(--titlebar-height);
          background: var(--bg-secondary);
          border-bottom: 1px solid var(--border-subtle);
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-shrink: 0;
          -webkit-app-region: drag;
        }
        .title-bar-drag {
          flex: 1;
          display: flex;
          align-items: center;
          padding-left: 12px;
          gap: 16px;
        }
        .title-bar-brand {
          display: flex;
          align-items: center;
          gap: 8px;
          font-size: 12px;
          color: var(--text-secondary);
        }
        .title-bar-center {
          flex: 1;
          display: flex;
          justify-content: center;
        }
        .connection-chip {
          display: flex;
          align-items: center;
          gap: 6px;
          padding: 4px 12px;
          border-radius: 12px;
          font-size: 11px;
          background: var(--bg-tertiary);
          color: var(--text-secondary);
          -webkit-app-region: no-drag;
          transition: all 0.15s;
        }
        .connection-chip:hover {
          background: var(--bg-hover);
          color: var(--text-primary);
        }
        .connection-chip.connected {
          background: rgba(78, 201, 176, 0.1);
          color: var(--success);
        }
        .title-bar-controls {
          display: flex;
          -webkit-app-region: no-drag;
        }
        .win-btn {
          width: 46px;
          height: var(--titlebar-height);
          display: flex;
          align-items: center;
          justify-content: center;
          color: var(--text-secondary);
        }
        .win-btn:hover {
          background: var(--bg-hover);
          color: var(--text-primary);
        }
        .win-btn.close:hover {
          background: #e81123;
          color: white;
        }
      `}</style>
    </div>
  )
}
