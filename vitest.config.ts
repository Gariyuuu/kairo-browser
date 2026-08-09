import { resolve } from 'node:path'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  resolve: {
    alias: {
      // Real Electron isn't resolvable/runnable inside vitest's plain Node
      // process — this stub lets pure-logic modules that reference a few
      // Electron APIs at module scope (e.g. main/projects/actions.ts) be
      // imported for testing without spinning up Electron itself.
      electron: resolve(__dirname, 'test/mocks/electron.ts'),
      '@main': resolve(__dirname, 'src/main'),
      '@preload': resolve(__dirname, 'src/preload'),
      '@renderer': resolve(__dirname, 'src/renderer/src'),
      '@shared': resolve(__dirname, 'src/shared')
    }
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts']
  }
})
