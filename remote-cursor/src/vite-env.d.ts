/// <reference types="vite/client" />

import type { RemoteCursorAPI } from '../electron/types'

declare global {
  interface Window {
    remoteCursor: RemoteCursorAPI
  }
}
