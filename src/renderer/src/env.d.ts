/// <reference types="vite/client" />

import type { KairoApi } from '../../preload/api'

declare global {
  interface Window {
    kairo?: KairoApi
  }
}

export {}
