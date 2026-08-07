import { app, BrowserWindow, session } from 'electron'
import { electronApp, optimizer } from '@electron-toolkit/utils'
import { createMainWindow, type KairoWindow } from '@main/browser/windowManager'
import { installApplicationMenu } from '@main/browser/menu'
import {
  registerInternalSchemeHandler,
  registerInternalSchemePrivileges
} from '@main/browser/internalProtocol'
import { registerIpcHandlers } from '@main/ipc/handlers'
import { registerPermissionHandlers } from '@main/security/permissions'
import { registerDownloadHandling } from '@main/downloads/downloadManager'
import { getSettings } from '@main/storage/settings'
import { loadSessionTabs, saveSessionTabs } from '@main/storage/sessions'
import { closeDb } from '@main/storage/db'
import { stopAllDevServers } from '@main/projects/devServers'
import { SIDEBAR_WIDTH_COLLAPSED, SIDEBAR_WIDTH_EXPANDED } from '@shared/constants/layout'

registerInternalSchemePrivileges()

let kairoWindow: KairoWindow | null = null

function persistSession(): void {
  if (!kairoWindow) return
  const settings = getSettings()
  if (!settings.restoreSessionOnLaunch) return
  saveSessionTabs(kairoWindow.tabs.urls().map((t) => ({ ...t, pinned: false })))
}

function bootstrapTabs(kw: KairoWindow): void {
  const settings = getSettings()
  kw.tabs.setLeftInset(
    settings.sidebarCollapsed ? SIDEBAR_WIDTH_COLLAPSED : SIDEBAR_WIDTH_EXPANDED
  )

  const restored = settings.restoreSessionOnLaunch ? loadSessionTabs() : []

  if (restored.length === 0) {
    kw.tabs.create({ url: 'kairo://home', activate: true })
    return
  }

  restored.forEach((tab) => {
    kw.tabs.create({ url: tab.url, activate: tab.isActive })
  })
}

function launchWindow(): void {
  kairoWindow = createMainWindow()
  registerDownloadHandling(session.defaultSession, kairoWindow.win)
  registerIpcHandlers(kairoWindow)
  installApplicationMenu(kairoWindow.win, kairoWindow.tabs)
  bootstrapTabs(kairoWindow)
  kairoWindow.win.on('close', persistSession)
}

process.on('uncaughtException', (err) => console.error('[kairo] uncaughtException', err))
process.on('unhandledRejection', (err) => console.error('[kairo] unhandledRejection', err))

app.whenReady().then(() => {
  electronApp.setAppUserModelId('com.gariyuu.kairo')

  app.on('browser-window-created', (_e, win) => optimizer.watchWindowShortcuts(win))

  registerInternalSchemeHandler()
  registerPermissionHandlers(session.defaultSession)

  launchWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) launchWindow()
  })
})

app.on('before-quit', () => stopAllDevServers())

app.on('window-all-closed', () => {
  stopAllDevServers()
  closeDb()
  if (process.platform !== 'darwin') app.quit()
})
