import { useState, useEffect, useCallback } from 'react'
import { ChevronRight, ChevronDown, File, Folder, RefreshCw } from 'lucide-react'
import type { RemoteFileEntry } from '../../electron/types'

interface SidebarProps {
  remotePath: string
  onOpenFile: (path: string, name: string) => void
}

export function Sidebar({ remotePath, onOpenFile }: SidebarProps) {
  const [expanded, setExpanded] = useState<Set<string>>(new Set([remotePath]))
  const [children, setChildren] = useState<Record<string, RemoteFileEntry[]>>({})
  const [loading, setLoading] = useState<string | null>(null)

  const loadDir = useCallback(async (path: string) => {
    setLoading(path)
    try {
      const entries = await window.remoteCursor.ssh.listDir(path)
      setChildren((prev) => ({ ...prev, [path]: entries }))
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(null)
    }
  }, [])

  useEffect(() => {
    loadDir(remotePath)
  }, [remotePath, loadDir])

  const toggleDir = async (path: string) => {
    setExpanded((prev) => {
      const next = new Set(prev)
      if (next.has(path)) next.delete(path)
      else next.add(path)
      return next
    })
    if (!children[path]) await loadDir(path)
  }

  const renderTree = (path: string, depth = 0) => {
    const entries = children[path] || []
    return entries.map((entry) => {
      const isDir = entry.type === 'directory'
      const isExpanded = expanded.has(entry.path)

      return (
        <div key={entry.path}>
          <div
            className={`tree-item ${isDir ? 'directory' : 'file'}`}
            style={{ paddingLeft: 8 + depth * 12 }}
            onClick={() => {
              if (isDir) toggleDir(entry.path)
              else onOpenFile(entry.path, entry.name)
            }}
          >
            {isDir ? (
              <>
                {isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                <Folder size={14} className="icon-folder" />
              </>
            ) : (
              <>
                <span className="tree-spacer" />
                <File size={14} className="icon-file" />
              </>
            )}
            <span className="tree-name">{entry.name}</span>
          </div>
          {isDir && isExpanded && renderTree(entry.path, depth + 1)}
        </div>
      )
    })
  }

  return (
    <div className="sidebar">
      <div className="sidebar-header">
        <span>EXPLORER</span>
        <button className="icon-btn" title="Refresh" onClick={() => loadDir(remotePath)}>
          <RefreshCw size={14} className={loading === remotePath ? 'spin' : ''} />
        </button>
      </div>
      <div className="sidebar-section">
        <div className="section-title">VPS: {remotePath}</div>
        <div className="tree">{renderTree(remotePath)}</div>
      </div>

      <style>{`
        .sidebar {
          width: var(--sidebar-width);
          background: var(--bg-secondary);
          border-right: 1px solid var(--border-subtle);
          display: flex;
          flex-direction: column;
          flex-shrink: 0;
          overflow: hidden;
        }
        .sidebar-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 10px 16px 6px;
          font-size: 11px;
          font-weight: 600;
          letter-spacing: 0.5px;
          color: var(--text-secondary);
        }
        .sidebar-section {
          flex: 1;
          overflow-y: auto;
          padding: 0 8px 8px;
        }
        .section-title {
          font-size: 11px;
          color: var(--text-muted);
          padding: 4px 8px;
          text-transform: uppercase;
        }
        .tree-item {
          display: flex;
          align-items: center;
          gap: 4px;
          padding: 3px 8px;
          border-radius: 4px;
          cursor: pointer;
          color: var(--text-primary);
          font-size: 12px;
        }
        .tree-item:hover {
          background: var(--bg-hover);
        }
        .tree-spacer { width: 14px; }
        .icon-folder { color: #dcb67a; }
        .icon-file { color: var(--text-secondary); }
        .tree-name {
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
        .spin { animation: spin 1s linear infinite; }
      `}</style>
    </div>
  )
}
