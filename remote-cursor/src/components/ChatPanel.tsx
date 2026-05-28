import { useState, useEffect, useRef } from 'react'
import { Send, Square, Bot, Wrench, CheckCircle, AlertCircle, Sparkles } from 'lucide-react'
import type { AgentStep } from '../../electron/types'

interface ChatPanelProps {
  connected: boolean
  openFiles: string[]
  cwd?: string
  onOpenSettings: () => void
}

interface ChatMessage {
  id: string
  role: 'user' | 'assistant' | 'tool' | 'error'
  content: string
  toolName?: string
  path?: string
}

export function ChatPanel({ connected, openFiles, cwd, onOpenSettings }: ChatPanelProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [input, setInput] = useState('')
  const [running, setRunning] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    const cleanup = window.remoteCursor.agent.onStep((step: AgentStep) => {
      if (step.type === 'done') {
        setRunning(false)
        return
      }

      const id = `msg-${Date.now()}-${Math.random()}`
      if (step.type === 'message') {
        setMessages((prev) => [...prev, { id, role: 'assistant', content: step.content }])
      } else if (step.type === 'tool_call') {
        setMessages((prev) => [
          ...prev,
          { id, role: 'tool', content: step.content, toolName: step.toolName, path: step.path }
        ])
      } else if (step.type === 'tool_result') {
        setMessages((prev) => [
          ...prev,
          { id, role: 'tool', content: step.content, toolName: `${step.toolName} → result`, path: step.path }
        ])
      } else if (step.type === 'error') {
        setMessages((prev) => [...prev, { id, role: 'error', content: step.content }])
        setRunning(false)
      }
    })
    return cleanup
  }, [])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const sendMessage = async () => {
    const prompt = input.trim()
    if (!prompt || running) return

    if (!connected) {
      setMessages((prev) => [
        ...prev,
        { id: `err-${Date.now()}`, role: 'error', content: 'Connect to your VPS first' }
      ])
      return
    }

    setInput('')
    setMessages((prev) => [...prev, { id: `user-${Date.now()}`, role: 'user', content: prompt }])
    setRunning(true)

    try {
      await window.remoteCursor.agent.run(prompt, { openFiles, cwd })
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'error',
          content: err instanceof Error ? err.message : String(err)
        }
      ])
      setRunning(false)
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      sendMessage()
    }
  }

  return (
    <div className="chat-panel">
      <div className="chat-header">
        <div className="chat-title">
          <Sparkles size={14} />
          <span>AI Agent</span>
        </div>
        {running && (
          <button className="btn btn-ghost stop-btn" onClick={() => window.remoteCursor.agent.stop()}>
            <Square size={12} fill="currentColor" />
            Stop
          </button>
        )}
      </div>

      <div className="chat-messages">
        {messages.length === 0 && (
          <div className="chat-empty">
            <Bot size={32} strokeWidth={1} />
            <p>Ask me to code on your VPS</p>
            <div className="examples">
              <button onClick={() => setInput('Create a Python Flask API with a /health endpoint')}>
                Create a Flask API
              </button>
              <button onClick={() => setInput('Fix the bug in the main file and run tests')}>
                Fix bugs & run tests
              </button>
              <button onClick={() => setInput('Set up a Node.js project with Express')}>
                Set up Node.js project
              </button>
            </div>
          </div>
        )}

        {messages.map((msg) => (
          <div key={msg.id} className={`chat-message ${msg.role}`}>
            {msg.role === 'user' && <div className="msg-label">You</div>}
            {msg.role === 'assistant' && (
              <div className="msg-label">
                <Bot size={12} /> Agent
              </div>
            )}
            {msg.role === 'tool' && (
              <div className="msg-label tool">
                <Wrench size={12} /> {msg.toolName}
                {msg.path && <span className="tool-path">{msg.path}</span>}
              </div>
            )}
            {msg.role === 'error' && (
              <div className="msg-label error">
                <AlertCircle size={12} /> Error
              </div>
            )}
            <div className="msg-content">
              <pre>{msg.content}</pre>
            </div>
          </div>
        ))}

        {running && (
          <div className="chat-message assistant">
            <div className="msg-label">
              <Bot size={12} /> Agent
            </div>
            <div className="typing-indicator">
              <span /><span /><span />
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      <div className="chat-input-area">
        <textarea
          ref={inputRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={connected ? 'Ask the AI to code on your VPS...' : 'Connect to VPS first...'}
          disabled={!connected || running}
          rows={3}
        />
        <button
          className="send-btn"
          onClick={sendMessage}
          disabled={!input.trim() || running || !connected}
        >
          <Send size={16} />
        </button>
      </div>

      <div className="chat-footer">
        <button className="link-btn" onClick={onOpenSettings}>
          Configure AI provider →
        </button>
      </div>

      <style>{`
        .chat-panel {
          width: var(--chat-width);
          background: var(--bg-secondary);
          border-left: 1px solid var(--border-subtle);
          display: flex;
          flex-direction: column;
          flex-shrink: 0;
        }
        .chat-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 10px 16px;
          border-bottom: 1px solid var(--border-subtle);
        }
        .chat-title {
          display: flex;
          align-items: center;
          gap: 6px;
          font-size: 12px;
          font-weight: 600;
          color: var(--text-primary);
        }
        .stop-btn { font-size: 11px; padding: 4px 8px; color: var(--error); }
        .chat-messages {
          flex: 1;
          overflow-y: auto;
          padding: 12px;
        }
        .chat-empty {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          height: 100%;
          color: var(--text-muted);
          gap: 8px;
          text-align: center;
        }
        .examples {
          display: flex;
          flex-direction: column;
          gap: 6px;
          margin-top: 12px;
          width: 100%;
        }
        .examples button {
          padding: 8px 12px;
          background: var(--bg-tertiary);
          border: 1px solid var(--border-subtle);
          border-radius: 6px;
          color: var(--text-secondary);
          font-size: 11px;
          text-align: left;
        }
        .examples button:hover {
          background: var(--bg-hover);
          color: var(--text-primary);
          border-color: var(--accent-purple);
        }
        .chat-message {
          margin-bottom: 12px;
        }
        .msg-label {
          display: flex;
          align-items: center;
          gap: 4px;
          font-size: 10px;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.5px;
          color: var(--accent-purple);
          margin-bottom: 4px;
        }
        .msg-label.tool { color: var(--warning); }
        .tool-path {
          margin-left: 6px;
          font-weight: 400;
          text-transform: none;
          letter-spacing: 0;
          color: var(--text-muted);
          max-width: 220px;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }
        .msg-label.error { color: var(--error); }
        .msg-content pre {
          font-family: var(--font-ui);
          font-size: 12px;
          line-height: 1.5;
          white-space: pre-wrap;
          word-break: break-word;
          color: var(--text-primary);
          background: var(--bg-tertiary);
          padding: 8px 10px;
          border-radius: 6px;
          max-height: 300px;
          overflow-y: auto;
        }
        .chat-message.user .msg-content pre {
          background: var(--bg-active);
        }
        .chat-message.tool .msg-content pre {
          font-family: var(--font-mono);
          font-size: 11px;
          color: var(--text-secondary);
        }
        .typing-indicator {
          display: flex;
          gap: 4px;
          padding: 8px;
        }
        .typing-indicator span {
          width: 6px;
          height: 6px;
          background: var(--accent-purple);
          border-radius: 50%;
          animation: bounce 1.4s infinite;
        }
        .typing-indicator span:nth-child(2) { animation-delay: 0.2s; }
        .typing-indicator span:nth-child(3) { animation-delay: 0.4s; }
        @keyframes bounce {
          0%, 80%, 100% { opacity: 0.3; transform: scale(0.8); }
          40% { opacity: 1; transform: scale(1); }
        }
        .chat-input-area {
          display: flex;
          gap: 8px;
          padding: 12px;
          border-top: 1px solid var(--border-subtle);
        }
        .chat-input-area textarea {
          flex: 1;
          background: var(--bg-input);
          border: 1px solid var(--border);
          border-radius: 8px;
          padding: 10px 12px;
          color: var(--text-primary);
          resize: none;
          outline: none;
          font-size: 12px;
          line-height: 1.4;
        }
        .chat-input-area textarea:focus {
          border-color: var(--accent-purple);
        }
        .send-btn {
          align-self: flex-end;
          width: 36px;
          height: 36px;
          display: flex;
          align-items: center;
          justify-content: center;
          background: var(--accent-purple);
          color: white;
          border-radius: 8px;
        }
        .send-btn:disabled {
          opacity: 0.4;
          cursor: not-allowed;
        }
        .send-btn:not(:disabled):hover {
          filter: brightness(1.1);
        }
        .chat-footer {
          padding: 6px 12px 10px;
          text-align: center;
        }
        .link-btn {
          font-size: 11px;
          color: var(--text-muted);
        }
        .link-btn:hover { color: var(--accent); }
      `}</style>
    </div>
  )
}
