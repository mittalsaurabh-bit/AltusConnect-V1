import { useEffect, useRef } from 'react'
import { Terminal } from '@xterm/xterm'
import { FitAddon } from '@xterm/addon-fit'
import { WebLinksAddon } from '@xterm/addon-web-links'
import '@xterm/xterm/css/xterm.css'

export function TerminalPanel() {
  const containerRef = useRef<HTMLDivElement>(null)
  const terminalRef = useRef<Terminal | null>(null)
  const fitAddonRef = useRef<FitAddon | null>(null)
  const sessionIdRef = useRef<number | null>(null)

  useEffect(() => {
    if (!containerRef.current) return

    const terminal = new Terminal({
      theme: {
        background: '#1e1e1e',
        foreground: '#cccccc',
        cursor: '#cccccc',
        selectionBackground: '#264f78',
        black: '#1e1e1e',
        red: '#f14c4c',
        green: '#4ec9b0',
        yellow: '#cca700',
        blue: '#3794ff',
        magenta: '#a371f7',
        cyan: '#29b8db',
        white: '#cccccc'
      },
      fontFamily: "'JetBrains Mono', Consolas, monospace",
      fontSize: 13,
      cursorBlink: true,
      allowProposedApi: true
    })

    const fitAddon = new FitAddon()
    terminal.loadAddon(fitAddon)
    terminal.loadAddon(new WebLinksAddon())
    terminal.open(containerRef.current)
    fitAddon.fit()

    terminalRef.current = terminal
    fitAddonRef.current = fitAddon

    let cleanupData: (() => void) | undefined
    let cleanupClose: (() => void) | undefined

    window.remoteCursor.ssh.startShell().then((sessionId) => {
      sessionIdRef.current = sessionId
      terminal.writeln('\x1b[32mConnected to VPS shell\x1b[0m\r\n')

      cleanupData = window.remoteCursor.ssh.onShellData((sid, data) => {
        if (sid === sessionId) terminal.write(data)
      })

      cleanupClose = window.remoteCursor.ssh.onShellClose((sid) => {
        if (sid === sessionId) terminal.writeln('\r\n\x1b[31mShell disconnected\x1b[0m')
      })

      terminal.onData((data) => {
        window.remoteCursor.ssh.shellWrite(sessionId, data)
      })
    })

    const resizeObserver = new ResizeObserver(() => {
      fitAddon.fit()
      if (sessionIdRef.current !== null) {
        window.remoteCursor.ssh.shellResize(
          sessionIdRef.current,
          terminal.cols,
          terminal.rows
        )
      }
    })
    resizeObserver.observe(containerRef.current)

    return () => {
      cleanupData?.()
      cleanupClose?.()
      resizeObserver.disconnect()
      terminal.dispose()
    }
  }, [])

  return (
    <div className="terminal-panel">
      <div className="terminal-header">
        <span>TERMINAL</span>
      </div>
      <div className="terminal-container" ref={containerRef} />

      <style>{`
        .terminal-panel {
          height: 220px;
          border-top: 1px solid var(--border-subtle);
          display: flex;
          flex-direction: column;
          flex-shrink: 0;
          background: var(--bg-primary);
        }
        .terminal-header {
          padding: 4px 16px;
          font-size: 11px;
          font-weight: 600;
          letter-spacing: 0.5px;
          color: var(--text-secondary);
          background: var(--bg-secondary);
          border-bottom: 1px solid var(--border-subtle);
        }
        .terminal-container {
          flex: 1;
          padding: 4px 8px;
          overflow: hidden;
        }
      `}</style>
    </div>
  )
}
