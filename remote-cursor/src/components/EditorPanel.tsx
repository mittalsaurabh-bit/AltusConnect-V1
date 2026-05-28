import Editor from '@monaco-editor/react'
import { X, Plug, Save } from 'lucide-react'
import type { OpenTab } from '../../electron/types'

interface EditorPanelProps {
  tabs: OpenTab[]
  activeTab: OpenTab | null
  activeTabPath: string | null
  connected: boolean
  onSelectTab: (path: string) => void
  onCloseTab: (path: string) => void
  onChangeContent: (path: string, content: string) => void
  onSaveTab: (path: string) => void
  onConnect: () => void
}

function getLanguage(filename: string): string {
  const ext = filename.split('.').pop()?.toLowerCase()
  const map: Record<string, string> = {
    ts: 'typescript', tsx: 'typescript', js: 'javascript', jsx: 'javascript',
    py: 'python', json: 'json', md: 'markdown', css: 'css', html: 'html',
    yml: 'yaml', yaml: 'yaml', sh: 'shell', bash: 'shell', go: 'go',
    rs: 'rust', java: 'java', rb: 'ruby', php: 'php', sql: 'sql'
  }
  return map[ext || ''] || 'plaintext'
}

export function EditorPanel({
  tabs,
  activeTab,
  activeTabPath,
  connected,
  onSelectTab,
  onCloseTab,
  onChangeContent,
  onSaveTab,
  onConnect
}: EditorPanelProps) {
  if (!connected) {
    return (
      <div className="editor-empty">
        <div className="empty-content">
          <Plug size={48} strokeWidth={1} />
          <h2>Connect to your VPS</h2>
          <p>SSH into your server and code remotely with AI assistance — just like Cursor.</p>
          <button className="btn btn-primary" onClick={onConnect}>
            Connect via SSH
          </button>
        </div>
        <style>{emptyStyles}</style>
      </div>
    )
  }

  return (
    <div className="editor-panel">
      {tabs.length > 0 && (
        <div className="tab-bar">
          {tabs.map((tab) => (
            <div
              key={tab.path}
              className={`tab ${tab.path === activeTabPath ? 'active' : ''}`}
              onClick={() => onSelectTab(tab.path)}
            >
              <span className="tab-name">
                {tab.isDirty && <span className="dirty-dot">●</span>}
                {tab.name}
              </span>
              <button
                className="tab-close"
                onClick={(e) => {
                  e.stopPropagation()
                  onCloseTab(tab.path)
                }}
              >
                <X size={12} />
              </button>
            </div>
          ))}
          {activeTab && (
            <button
              className="save-btn"
              title="Save (Ctrl+S)"
              onClick={() => onSaveTab(activeTab.path)}
            >
              <Save size={14} />
            </button>
          )}
        </div>
      )}

      <div className="editor-content">
        {activeTab ? (
          <Editor
            height="100%"
            language={getLanguage(activeTab.name)}
            value={activeTab.content}
            theme="vs-dark"
            options={{
              fontSize: 13,
              fontFamily: "'JetBrains Mono', 'Fira Code', Consolas, monospace",
              minimap: { enabled: true },
              scrollBeyondLastLine: false,
              wordWrap: 'on',
              tabSize: 2,
              automaticLayout: true,
              padding: { top: 8 }
            }}
            onChange={(value) => onChangeContent(activeTab.path, value || '')}
          />
        ) : (
          <div className="editor-welcome">
            <h3>Remote Cursor</h3>
            <p>Open a file from the explorer or ask the AI to start coding on your VPS.</p>
            <div className="shortcuts">
              <div><kbd>Ctrl+S</kbd> Save file</div>
              <div><kbd>Ctrl+`</kbd> Toggle terminal</div>
            </div>
          </div>
        )}
      </div>

      <style>{`
        .editor-panel {
          flex: 1;
          display: flex;
          flex-direction: column;
          overflow: hidden;
          background: var(--bg-primary);
        }
        .tab-bar {
          display: flex;
          background: var(--bg-secondary);
          border-bottom: 1px solid var(--border-subtle);
          overflow-x: auto;
          align-items: center;
        }
        .tab {
          display: flex;
          align-items: center;
          gap: 6px;
          padding: 0 12px;
          height: 35px;
          border-right: 1px solid var(--border-subtle);
          cursor: pointer;
          color: var(--text-secondary);
          font-size: 12px;
          flex-shrink: 0;
        }
        .tab.active {
          background: var(--bg-primary);
          color: var(--text-primary);
          border-top: 1px solid var(--accent);
        }
        .tab:hover { background: var(--bg-hover); }
        .tab.active:hover { background: var(--bg-primary); }
        .dirty-dot { color: var(--text-primary); margin-right: 2px; font-size: 10px; }
        .tab-close {
          opacity: 0;
          padding: 2px;
          border-radius: 3px;
        }
        .tab:hover .tab-close, .tab.active .tab-close { opacity: 1; }
        .tab-close:hover { background: var(--bg-active); }
        .save-btn {
          margin-left: auto;
          margin-right: 8px;
          padding: 4px 8px;
          color: var(--text-secondary);
          border-radius: 4px;
        }
        .save-btn:hover { background: var(--bg-hover); color: var(--text-primary); }
        .editor-content { flex: 1; overflow: hidden; }
        .editor-welcome {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          height: 100%;
          color: var(--text-secondary);
          gap: 8px;
        }
        .editor-welcome h3 { color: var(--text-primary); font-size: 18px; }
        .shortcuts { margin-top: 16px; display: flex; gap: 24px; font-size: 12px; }
        kbd {
          background: var(--bg-tertiary);
          padding: 2px 6px;
          border-radius: 3px;
          border: 1px solid var(--border);
          margin-right: 6px;
        }
        ${emptyStyles}
      `}</style>
    </div>
  )
}

const emptyStyles = `
  .editor-empty {
    flex: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    background: var(--bg-primary);
  }
  .empty-content {
    text-align: center;
    max-width: 400px;
    color: var(--text-secondary);
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 12px;
  }
  .empty-content h2 { color: var(--text-primary); font-size: 20px; }
  .empty-content p { line-height: 1.5; font-size: 13px; }
`
