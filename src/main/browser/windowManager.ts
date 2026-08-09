import { BrowserWindow, shell } from 'electron'
import { join } from 'node:path'
import { is } from '@electron-toolkit/utils'
import { TabManager } from './tabManager'

export interface KairoWindow {
  win: BrowserWindow
  tabs: TabManager
}

export function createMainWindow(): KairoWindow {
  // hiddenInset + a custom traffic-light position only make sense with
  // macOS's native traffic-light window controls — applying them
  // unconditionally on Windows/Linux would hide the title bar with no
  // window controls left to replace it. Gating this restores a normal
  // default frame there instead of a broken one; it does not make the
  // custom chrome (Toolbar.tsx) Windows/Linux-native — the app remains
  // macOS-only in practice (see DEPLOYMENT.md), this just stops the
  // window from being actively broken if ever launched elsewhere.
  const macTitleBarOptions =
    process.platform === 'darwin'
      ? ({
          titleBarStyle: 'hiddenInset',
          trafficLightPosition: { x: 20, y: 22 }
        } as const)
      : {}

  const win = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 860,
    minHeight: 560,
    show: false,
    backgroundColor: '#0a0a0f',
    ...macTitleBarOptions,
    webPreferences: {
      preload: join(__dirname, '../preload/index.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true
    }
  })

  win.once('ready-to-show', () => win.show())

  win.webContents.on('preload-error', (_event, preloadPath, error) => {
    console.error('[kairo] chrome preload failed to load', preloadPath, error)
  })

  win.webContents.setWindowOpenHandler(({ url }) => {
    void shell.openExternal(url)
    return { action: 'deny' }
  })

  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    void win.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    void win.loadFile(join(__dirname, '../renderer/index.html'))
  }

  const tabs = new TabManager(win)

  return { win, tabs }
}
