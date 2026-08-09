import { Menu, app, type BrowserWindow } from 'electron'
import type { TabManager } from './tabManager'

/**
 * Kairo-specific shortcuts (new tab, close tab, reload, back/forward, focus
 * URL bar) are registered as application-menu accelerators rather than a
 * renderer keydown listener, because the renderer keydown listener only sees
 * events when the chrome UI itself has focus — not when a tab's
 * WebContentsView (e.g. a regular website, or the New Tab page) is focused,
 * which is most of the time. Accelerators fire based on the focused
 * BrowserWindow regardless of which child view has input focus.
 */
export function installApplicationMenu(win: BrowserWindow, tabs: TabManager): void {
  const activeId = (): string | undefined => tabs.getAll().find((t) => t.isActive)?.id

  const template: Electron.MenuItemConstructorOptions[] = [
    {
      label: app.name,
      submenu: [
        { role: 'about' },
        { type: 'separator' },
        { role: 'hide' },
        { role: 'hideOthers' },
        { role: 'unhide' },
        { type: 'separator' },
        { role: 'quit' }
      ]
    },
    {
      label: 'File',
      submenu: [
        {
          label: 'New Tab',
          accelerator: 'CmdOrCtrl+T',
          click: () => tabs.create({ url: 'kairo://home', activate: true })
        },
        {
          label: 'Close Tab',
          accelerator: 'CmdOrCtrl+W',
          click: () => {
            const id = activeId()
            if (id) tabs.close(id)
          }
        },
        {
          label: 'Reopen Closed Tab',
          accelerator: 'CmdOrCtrl+Shift+T',
          click: () => tabs.reopenLastClosed()
        },
        {
          label: 'Project Orbit',
          accelerator: 'CmdOrCtrl+Shift+P',
          click: () => {
            const id = activeId()
            if (id) tabs.navigate(id, 'kairo://projects')
            else tabs.create({ url: 'kairo://projects', activate: true })
          }
        }
      ]
    },
    {
      label: 'Edit',
      submenu: [
        { role: 'undo' },
        { role: 'redo' },
        { type: 'separator' },
        { role: 'cut' },
        { role: 'copy' },
        { role: 'paste' },
        { role: 'selectAll' }
      ]
    },
    {
      label: 'View',
      submenu: [
        {
          label: 'Focus Address Bar',
          accelerator: 'CmdOrCtrl+L',
          click: () => win.webContents.send('shortcut:focus-url-bar')
        },
        {
          label: 'Reload',
          accelerator: 'CmdOrCtrl+R',
          click: () => {
            const id = activeId()
            if (id) tabs.reload(id)
          }
        },
        {
          label: 'Back',
          accelerator: 'CmdOrCtrl+[',
          click: () => {
            const id = activeId()
            if (id) tabs.goBack(id)
          }
        },
        {
          label: 'Forward',
          accelerator: 'CmdOrCtrl+]',
          click: () => {
            const id = activeId()
            if (id) tabs.goForward(id)
          }
        },
        { type: 'separator' },
        {
          label: 'Tab Universe',
          accelerator: 'CmdOrCtrl+Shift+Space',
          click: () => win.webContents.send('shortcut:toggle-tab-universe')
        },
        {
          label: 'AI Sidebar',
          accelerator: 'CmdOrCtrl+J',
          click: () => win.webContents.send('shortcut:toggle-ai-sidebar')
        },
        { type: 'separator' },
        { role: 'toggleDevTools' },
        { type: 'separator' },
        { role: 'togglefullscreen' }
      ]
    },
    {
      label: 'Workspace',
      submenu: [
        {
          label: 'New Workspace',
          click: () => {
            const ws = tabs.createWorkspace('New Workspace')
            tabs.switchWorkspace(ws.id)
            installApplicationMenu(win, tabs)
          }
        },
        { type: 'separator' },
        ...tabs.getWorkspaces().map((ws, i) => ({
          label: ws.name,
          accelerator: i < 9 ? `CmdOrCtrl+${i + 1}` : undefined,
          type: 'radio' as const,
          checked: ws.id === tabs.getActiveWorkspaceId(),
          click: () => {
            tabs.switchWorkspace(ws.id)
            installApplicationMenu(win, tabs)
          }
        }))
      ]
    },
    {
      label: 'Window',
      submenu: [{ role: 'minimize' }, { role: 'zoom' }, { role: 'front' }]
    }
  ]

  Menu.setApplicationMenu(Menu.buildFromTemplate(template))
}
