import { useState, useEffect } from 'react'
import { X } from 'lucide-react'
import type { AIProviderConfig } from '../../electron/types'

interface SettingsModalProps {
  onClose: () => void
}

const defaultConfig: AIProviderConfig = {
  provider: 'openai',
  apiKey: '',
  model: 'gpt-4o',
  baseUrl: ''
}

const MODELS: Record<string, string[]> = {
  openai: ['gpt-4o', 'gpt-4o-mini', 'gpt-4-turbo', 'o1-mini'],
  anthropic: ['claude-sonnet-4-20250514', 'claude-3-5-sonnet-20241022'],
  custom: ['gpt-4o', 'custom-model']
}

export function SettingsModal({ onClose }: SettingsModalProps) {
  const [config, setConfig] = useState<AIProviderConfig>(defaultConfig)
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    window.remoteCursor.settings.getAIConfig().then((c) => {
      if (c) setConfig(c)
    })
  }, [])

  const update = (patch: Partial<AIProviderConfig>) => {
    setConfig((prev) => ({ ...prev, ...patch }))
    setSaved(false)
  }

  const handleSave = async () => {
    await window.remoteCursor.settings.saveAIConfig(config)
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>AI Provider Settings</h2>
          <button className="icon-btn" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <div className="modal-body">
          <p className="settings-desc">
            Connect an AI provider so the agent can read, write, and run commands on your VPS — just like Cursor.
          </p>

          <div className="form-group">
            <label>Provider</label>
            <select
              value={config.provider}
              onChange={(e) =>
                update({
                  provider: e.target.value as AIProviderConfig['provider'],
                  model: MODELS[e.target.value]?.[0] || config.model
                })
              }
            >
              <option value="openai">OpenAI</option>
              <option value="anthropic">Anthropic (via compatible API)</option>
              <option value="custom">Custom / OpenRouter / Local</option>
            </select>
          </div>

          <div className="form-group">
            <label>API Key</label>
            <input
              type="password"
              value={config.apiKey}
              onChange={(e) => update({ apiKey: e.target.value })}
              placeholder="sk-..."
            />
          </div>

          <div className="form-group">
            <label>Model</label>
            <select value={config.model} onChange={(e) => update({ model: e.target.value })}>
              {(MODELS[config.provider] || []).map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>

          {(config.provider === 'custom' || config.provider === 'anthropic') && (
            <div className="form-group">
              <label>Base URL (optional)</label>
              <input
                value={config.baseUrl || ''}
                onChange={(e) => update({ baseUrl: e.target.value })}
                placeholder={
                  config.provider === 'anthropic'
                    ? 'https://api.anthropic.com/v1'
                    : 'https://openrouter.ai/api/v1'
                }
              />
            </div>
          )}

          <div className="info-box">
            <strong>How it works</strong>
            <ul>
              <li>AI reads and writes files directly on your VPS via SSH</li>
              <li>Runs shell commands to install deps, test, and deploy</li>
              <li>Your API key is stored locally on your desktop — never sent to our servers</li>
            </ul>
          </div>
        </div>

        <div className="modal-footer">
          {saved && <span className="saved-msg">Saved!</span>}
          <button className="btn btn-secondary" onClick={onClose}>
            Close
          </button>
          <button className="btn btn-primary" onClick={handleSave}>
            Save settings
          </button>
        </div>

        <style>{`
          .settings-desc {
            color: var(--text-secondary);
            font-size: 12px;
            line-height: 1.5;
            margin-bottom: 16px;
          }
          .info-box {
            background: var(--bg-tertiary);
            border: 1px solid var(--border-subtle);
            border-radius: 6px;
            padding: 12px 14px;
            margin-top: 8px;
            font-size: 12px;
            color: var(--text-secondary);
          }
          .info-box strong { color: var(--text-primary); display: block; margin-bottom: 6px; }
          .info-box ul { padding-left: 16px; line-height: 1.6; }
          .saved-msg { color: var(--success); font-size: 12px; margin-right: auto; }
        `}</style>
      </div>
    </div>
  )
}
