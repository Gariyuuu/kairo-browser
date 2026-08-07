import { resolve } from 'node:path'
import { defineConfig, externalizeDepsPlugin } from 'electron-vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  main: {
    plugins: [externalizeDepsPlugin()],
    resolve: {
      alias: {
        '@main': resolve('src/main'),
        '@shared': resolve('src/shared')
      }
    }
  },
  // index.ts and tab.ts are built as fully independent, self-contained
  // bundles (each duplicates its own copy of the IPC glue below) rather than
  // sharing a module: Electron's sandboxed preload loader (sandbox: true)
  // has a restricted require() that can only resolve 'electron' and Node
  // builtins, not relative requires — so a shared chunk between the two
  // entries (which Rollup would normally extract for tree-shaking) breaks
  // at runtime with "module not found".
  preload: {
    plugins: [externalizeDepsPlugin()],
    resolve: {
      alias: {
        '@preload': resolve('src/preload'),
        '@shared': resolve('src/shared')
      }
    },
    build: {
      rollupOptions: {
        input: {
          index: resolve('src/preload/index.ts'),
          tab: resolve('src/preload/tab.ts')
        },
        output: {
          format: 'cjs',
          entryFileNames: '[name].cjs',
          manualChunks: undefined,
          inlineDynamicImports: false
        },
        preserveEntrySignatures: 'strict'
      }
    }
  },
  renderer: {
    root: 'src/renderer',
    resolve: {
      alias: {
        '@renderer': resolve('src/renderer/src'),
        '@shared': resolve('src/shared')
      }
    },
    plugins: [react()]
  }
})
