# Remote Cursor

A **Cursor-like desktop IDE** that connects to your VPS over SSH and lets an AI agent read, write, and run code on your server — from your local machine.

![Remote Cursor](https://img.shields.io/badge/platform-Windows%20%7C%20macOS%20%7C%20Linux-blue)

## Features

- **SSH connection** — Connect with private key or password; save multiple VPS profiles
- **Remote file explorer** — Browse and edit files on your VPS with Monaco Editor (same engine as VS Code/Cursor)
- **Integrated terminal** — Full interactive shell on your VPS
- **Auto reconnect** — Restores the last SSH session automatically after disconnects/restarts
- **AI coding agent** — OpenAI (or compatible API) agent that:
  - Lists and reads remote files
  - Creates and edits files on the VPS
  - Runs shell commands (install, test, deploy)
  - Shows inline diff previews for file edits/writes in chat tool results
  - Works like Cursor’s agent, but targets your server
- **Cursor-inspired UI** — Dark theme, activity bar, sidebar, editor tabs, AI chat panel

## Quick start

### Prerequisites

- Node.js 18+
- An SSH-accessible VPS
- An OpenAI API key (or compatible endpoint)

### Install & run

```bash
cd remote-cursor
npm install
npm run dev
```

### Build desktop app

```bash
# Linux
npm run package:linux

# macOS
npm run package:mac

# Windows
npm run package:win
```

Installers are written to `remote-cursor/release/`.

## Usage

1. **Connect** — Click “Connect to VPS”, enter host, user, SSH key (or password), and remote project path.
2. **Configure AI** — Open Settings → add your OpenAI API key and model.
3. **Code** — Use the file explorer and editor, or ask the AI agent in the chat panel, e.g.:
   - “Create a FastAPI app with a `/health` endpoint”
   - “Fix the bug in `main.py` and run tests”
   - “Set up a Next.js project in this directory”

The agent runs tools on your VPS over SSH; changes appear in the explorer and open tabs.

## Architecture

```
┌─────────────────────────────────────────────────────────┐
│  Desktop (Electron + React)                             │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌────────────┐ │
│  │ Explorer │ │  Editor  │ │ Terminal │ │  AI Chat   │ │
│  └────┬─────┘ └────┬─────┘ └────┬─────┘ └─────┬──────┘ │
│       └────────────┴────────────┴─────────────┘        │
│                         │ IPC                           │
│              ┌──────────▼──────────┐                    │
│              │  SSH Manager (ssh2) │                    │
│              │  Coding Agent (AI)  │                    │
│              └──────────┬──────────┘                    │
└─────────────────────────┼───────────────────────────────┘
                          │ SSH / SFTP
                ┌─────────▼─────────┐
                │   Your VPS        │
                │   (remote files)  │
                └───────────────────┘
```

## Security notes

- SSH keys and API keys are stored **locally** via `electron-store` on your machine.
- Nothing is sent to third parties except your chosen AI provider when you use the agent.
- Use a dedicated SSH user with limited permissions when possible.

## Tech stack

- **Electron** — Desktop shell
- **React + TypeScript** — UI
- **Monaco Editor** — Code editing
- **xterm.js** — Terminal
- **ssh2** — SSH/SFTP
- **OpenAI SDK** — AI agent with tool calling

## License

MIT
