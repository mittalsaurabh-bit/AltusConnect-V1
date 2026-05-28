import { useState, useEffect } from 'react'
import { X, Key, Lock, FolderOpen } from 'lucide-react'
import type { SSHConnectionConfig, SSHConnectionStatus } from '../../electron/types'

interface ConnectionModalProps {
  onClose: () => void
  onConnected: (status: SSHConnectionStatus) => void
}

const emptyConfig: SSHConnectionConfig = {
  name: 'My VPS',
  host: '',
  port: 22,
  username: 'root',
  authMethod: 'privateKey',
  privateKey: '',
  passphrase: '',
  password: '',
  remotePath: '/home'
}

export function ConnectionModal({ onClose, onConnected }: ConnectionModalProps) {
  const [config, setConfig] = useState<SSHConnectionConfig>(emptyConfig)
  const [savedConnections, setSavedConnections] = useState<SSHConnectionConfig[]>([])
  const [connecting, setConnecting] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    window.remoteCursor.settings.getConnections().then(setSavedConnections)
  }, [])

  const update = (patch: Partial<SSHConnectionConfig>) => {
    setConfig((prev) => ({ ...prev, ...patch }))
    setError('')
  }

  const pickKeyFile = async () => {
    const key = await window.remoteCursor.settings.pickKeyFile()
    if (key) update({ privateKey: key })
  }

  const loadSaved = (conn: SSHConnectionConfig) => {
    setConfig({ ...conn })
  }

  const handleConnect = async () => {
    if (!config.host || !config.username) {
      setError('Host and username are required')
      return
    }
    if (config.authMethod === 'privateKey' && !config.privateKey) {
      setError('Private key is required')
      return
    }
    if (config.authMethod === 'password' && !config.password) {
      setError('Password is required')
      return
    }

    setConnecting(true)
    setError('')

    try {
      await window.remoteCursor.settings.saveConnection(config)
      const status = await window.remoteCursor.ssh.connect(config)
      if (status.connected) {
        onConnected(status)
      } else {
        setError(status.error || 'Connection failed')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setConnecting(false)
    }
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal connection-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Connect to VPS via SSH</h2>
          <button className="icon-btn" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <div className="modal-body">
          {savedConnections.length > 0 && (
            <div className="saved-connections">
              <label>Saved connections</label>
              <div className="saved-list">
                {savedConnections.map((conn) => (
                  <button key={conn.id} className="saved-item" onClick={() => loadSaved(conn)}>
                    <span>{conn.name}</span>
                    <span className="saved-host">{conn.username}@{conn.host}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="form-group">
            <label>Connection name</label>
            <input
              value={config.name}
              onChange={(e) => update({ name: e.target.value })}
              placeholder="My Production Server"
            />
          </div>

          <div className="form-row">
            <div className="form-group flex-2">
              <label>Host</label>
              <input
                value={config.host}
                onChange={(e) => update({ host: e.target.value })}
                placeholder="192.168.1.100 or server.example.com"
              />
            </div>
            <div className="form-group flex-1">
              <label>Port</label>
              <input
                type="number"
                value={config.port}
                onChange={(e) => update({ port: parseInt(e.target.value) || 22 })}
              />
            </div>
          </div>

          <div className="form-group">
            <label>Username</label>
            <input
              value={config.username}
              onChange={(e) => update({ username: e.target.value })}
              placeholder="root"
            />
          </div>

          <div className="form-group">
            <label>Remote project path</label>
            <input
              value={config.remotePath}
              onChange={(e) => update({ remotePath: e.target.value })}
              placeholder="/home/user/project"
            />
          </div>

          <div className="auth-toggle">
            <button
              className={config.authMethod === 'privateKey' ? 'active' : ''}
              onClick={() => update({ authMethod: 'privateKey' })}
            >
              <Key size={14} /> SSH Key
            </button>
            <button
              className={config.authMethod === 'password' ? 'active' : ''}
              onClick={() => update({ authMethod: 'password' })}
            >
              <Lock size={14} /> Password
            </button>
          </div>

          {config.authMethod === 'privateKey' ? (
            <>
              <div className="form-group">
                <label>Private key</label>
                <textarea
                  value={config.privateKey}
                  onChange={(e) => update({ privateKey: e.target.value })}
                  placeholder="-----BEGIN OPENSSH PRIVATE KEY-----"
                  rows={5}
                />
                <button className="btn btn-secondary pick-key-btn" onClick={pickKeyFile}>
                  <FolderOpen size={14} /> Browse key file
                </button>
              </div>
              <div className="form-group">
                <label>Passphrase (optional)</label>
                <input
                  type="password"
                  value={config.passphrase}
                  onChange={(e) => update({ passphrase: e.target.value })}
                />
              </div>
            </>
          ) : (
            <div className="form-group">
              <label>Password</label>
              <input
                type="password"
                value={config.password}
                onChange={(e) => update({ password: e.target.value })}
              />
            </div>
          )}

          {error && <div className="error-msg">{error}</div>}
        </div>

        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button className="btn btn-primary" onClick={handleConnect} disabled={connecting}>
            {connecting ? 'Connecting...' : 'Connect'}
          </button>
        </div>

        <style>{`
          .connection-modal { width: 520px; }
          .saved-connections { margin-bottom: 16px; }
          .saved-list { display: flex; flex-direction: column; gap: 4px; margin-top: 6px; }
          .saved-item {
            display: flex;
            justify-content: space-between;
            padding: 8px 12px;
            background: var(--bg-tertiary);
            border-radius: 4px;
            text-align: left;
            font-size: 12px;
          }
          .saved-item:hover { background: var(--bg-hover); }
          .saved-host { color: var(--text-muted); }
          .form-row { display: flex; gap: 12px; }
          .flex-1 { flex: 1; }
          .flex-2 { flex: 2; }
          .auth-toggle {
            display: flex;
            gap: 8px;
            margin-bottom: 14px;
          }
          .auth-toggle button {
            flex: 1;
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 6px;
            padding: 8px;
            background: var(--bg-tertiary);
            border: 1px solid var(--border);
            border-radius: 4px;
            font-size: 12px;
            color: var(--text-secondary);
          }
          .auth-toggle button.active {
            border-color: var(--accent);
            color: var(--accent);
            background: rgba(0, 120, 212, 0.1);
          }
          .pick-key-btn { margin-top: 6px; width: 100%; justify-content: center; }
          .error-msg {
            color: var(--error);
            font-size: 12px;
            padding: 8px 12px;
            background: rgba(241, 76, 76, 0.1);
            border-radius: 4px;
            margin-top: 8px;
          }
        `}</style>
      </div>
    </div>
  )
}
