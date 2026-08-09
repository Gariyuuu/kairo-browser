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
import { registerRequestBlocking } from '@main/security/shields'
import { registerDownloadHandling } from '@main/downloads/downloadManager'
import { getSettings } from '@main/storage/settings'
import { loadWorkspaceSnapshot, saveWorkspaceSnapshot } from '@main/storage/workspaces'
import { closeDb } from '@main/storage/db'
import { stopAllDevServers } from '@main/projects/devServers'
import {
  SIDEBAR_WIDTH_COLLAPSED,
  SIDEBAR_WIDTH_EXPANDED
} from '@shared/constants/layout'

registerInternalSchemePrivileges()

let kairoWindow: KairoWindow | null = null

function persistSession(): void {
  if (!kairoWindow) return
  const settings = getSettings()
  if (!settings.restoreSessionOnLaunch) return
  saveWorkspaceSnapshot({
    workspaces: kairoWindow.tabs.getWorkspaces(),
    activeWorkspaceId: kairoWindow.tabs.getActiveWorkspaceId(),
    tabs: kairoWindow.tabs.snapshotForPersistence()
  })
}

function bootstrapTabs(kw: KairoWindow): void {
  const settings = getSettings()
  kw.tabs.setLeftInset(settings.sidebarCollapsed ? SIDEBAR_WIDTH_COLLAPSED : SIDEBAR_WIDTH_EXPANDED)
  kw.tabs.setTabLayout(settings.tabLayout)
  // sleepAfterMinutes is intentionally not set here — registerIpcHandlers()
  // (called before this) already applied the correct *effective* value via
  // recomputeBatterySaver(), which accounts for Battery Saver overriding
  // the raw setting. Setting it again here would silently clobber that.

  const snapshot = settings.restoreSessionOnLaunch ? loadWorkspaceSnapshot() : null

  if (snapshot && snapshot.workspaces.length > 0) {
    kw.tabs.hydrateWorkspaces(snapshot.workspaces, snapshot.activeWorkspaceId ?? snapshot.workspaces[0]!.id)
  }

  if (snapshot && snapshot.tabs.length > 0) {
    kw.tabs.restoreTabs(snapshot.tabs)
  } else {
    kw.tabs.create({ url: 'kairo://home', activate: true })
  }
}

function launchWindow(): void {
  kairoWindow = createMainWindow()
  registerDownloadHandling(session.defaultSession, kairoWindow.win)
  registerRequestBlocking(session.defaultSession, kairoWindow.tabs)
  registerIpcHandlers(kairoWindow)
  installApplicationMenu(kairoWindow.win, kairoWindow.tabs)
  bootstrapTabs(kairoWindow)
  kairoWindow.win.on('close', persistSession)
  kairoWindow.win.on('closed', () => kairoWindow?.tabs.dispose())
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
