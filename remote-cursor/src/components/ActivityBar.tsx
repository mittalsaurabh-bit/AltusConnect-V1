import { Files, Terminal, MessageSquare, Settings } from 'lucide-react'
import type { View } from '../App'

interface ActivityBarProps {
  activeView: View
  chatOpen: boolean
  terminalOpen: boolean
  onViewChange: (view: View) => void
}

export function ActivityBar({ activeView, chatOpen, terminalOpen, onViewChange }: ActivityBarProps) {
  const items = [
    { id: 'explorer' as View, icon: Files, title: 'Explorer' },
    { id: 'terminal' as View, icon: Terminal, title: 'Terminal' },
    { id: 'chat' as View, icon: MessageSquare, title: 'AI Chat' },
    { id: 'settings' as View, icon: Settings, title: 'Settings' }
  ]

  return (
    <div className="activity-bar">
      {items.map(({ id, icon: Icon, title }) => {
        const isActive =
          id === 'chat' ? chatOpen : id === 'terminal' ? terminalOpen : activeView === id
        return (
          <button
            key={id}
            className={`activity-item ${isActive ? 'active' : ''}`}
            title={title}
            onClick={() => onViewChange(id)}
          >
            <Icon size={22} strokeWidth={1.5} />
          </button>
        )
      })}

      <style>{`
        .activity-bar {
          width: var(--activitybar-width);
          background: var(--bg-secondary);
          border-right: 1px solid var(--border-subtle);
          display: flex;
          flex-direction: column;
          align-items: center;
          padding-top: 8px;
          gap: 4px;
          flex-shrink: 0;
        }
        .activity-item {
          width: 40px;
          height: 40px;
          display: flex;
          align-items: center;
          justify-content: center;
          color: var(--text-muted);
          border-radius: 6px;
          position: relative;
        }
        .activity-item:hover {
          color: var(--text-primary);
        }
        .activity-item.active {
          color: var(--text-primary);
        }
        .activity-item.active::before {
          content: '';
          position: absolute;
          left: 0;
          top: 8px;
          bottom: 8px;
          width: 2px;
          background: var(--text-primary);
          border-radius: 0 2px 2px 0;
        }
      `}</style>
    </div>
  )
}
