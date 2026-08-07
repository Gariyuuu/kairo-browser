import { BrowserWindow, Menu, WebContentsView, clipboard, shell } from 'electron'
import { join } from 'node:path'
import { randomUUID } from 'node:crypto'
import { IpcChannel } from '@shared/constants/ipc'
import { TOOLBAR_HEIGHT } from '@shared/constants/layout'
import type { CreateTabOptions, TabState } from '@shared/types/tabs'
import { isNavigationAllowed, resolveOmniboxInput } from './navigation'
import { recordVisit } from '@main/storage/history'

interface Tab {
  id: string
  view: WebContentsView
  createdAt: number
}

export class TabManager {
  private readonly win: BrowserWindow
  private readonly tabs: Tab[] = []
  private activeId: string | null = null
  private readonly closedStack: string[] = []
  private leftInset = 0

  constructor(win: BrowserWindow) {
    this.win = win
    this.win.on('resize', () => this.updateActiveBounds())
  }

  private get active(): Tab | undefined {
    return this.tabs.find((t) => t.id === this.activeId)
  }

  private bounds(): Electron.Rectangle {
    const [width = 0, height = 0] = this.win.getContentSize()
    return {
      x: this.leftInset,
      y: TOOLBAR_HEIGHT,
      width: Math.max(0, width - this.leftInset),
      height: Math.max(0, height - TOOLBAR_HEIGHT)
    }
  }

  private updateActiveBounds(): void {
    this.active?.view.setBounds(this.bounds())
  }

  /** Called when the chrome's sidebar width changes, so tab content reflows around it. */
  setLeftInset(px: number): void {
    this.leftInset = Math.max(0, px)
    this.updateActiveBounds()
  }

  create(options: CreateTabOptions = {}): string {
    const id = randomUUID()
    const view = new WebContentsView({
      webPreferences: {
        preload: join(__dirname, '../preload/tab.cjs'),
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: true,
        webSecurity: true
      }
    })

    const wc = view.webContents

    wc.on('preload-error', (_event, preloadPath, error) => {
      console.error('[kairo] tab preload failed to load', preloadPath, error)
    })
    wc.on('render-process-gone', (_e, details) => {
      console.error('[kairo] render-process-gone', id, details)
    })

    wc.setWindowOpenHandler(({ url }) => {
      this.create({ url, activate: true })
      return { action: 'deny' }
    })

    wc.on('will-navigate', (event, url) => {
      if (!isNavigationAllowed(url)) event.preventDefault()
    })

    wc.on('context-menu', (_event, params) => this.showPageContextMenu(id, params))

    wc.on('page-title-updated', () => this.broadcastState())
    wc.on('page-favicon-updated', (_event, favicons) => {
      trackFavicon(wc, favicons)
      this.broadcastState()
    })
    wc.on('did-start-loading', () => this.broadcastState())
    wc.on('did-stop-loading', () => {
      this.broadcastState()
      if (!wc.isDestroyed()) {
        recordVisit(wc.getURL(), wc.getTitle(), extractFavicon(wc))
      }
    })
    wc.on('did-navigate', () => this.broadcastState())
    wc.on('did-navigate-in-page', () => this.broadcastState())
    wc.on('audio-state-changed', () => this.broadcastState())

    const tab: Tab = { id, view, createdAt: Date.now() }
    this.tabs.push(tab)

    void wc.loadURL(resolveOmniboxInput(options.url ?? 'kairo://home'))

    if (options.activate !== false) {
      this.activate(id)
    } else {
      this.broadcastState()
    }

    return id
  }

  duplicate(id: string): string | null {
    const tab = this.tabs.find((t) => t.id === id)
    if (!tab || tab.view.webContents.isDestroyed()) return null
    return this.create({ url: tab.view.webContents.getURL(), activate: true })
  }

  activate(id: string): void {
    const next = this.tabs.find((t) => t.id === id)
    if (!next) return

    if (this.active && this.active.id !== id) {
      this.win.contentView.removeChildView(this.active.view)
    }

    this.activeId = id
    this.win.contentView.addChildView(next.view)
    next.view.setBounds(this.bounds())
    this.broadcastState()
  }

  close(id: string): void {
    const index = this.tabs.findIndex((t) => t.id === id)
    if (index === -1) return
    const [tab] = this.tabs.splice(index, 1)
    if (!tab) return

    const url = tab.view.webContents.isDestroyed() ? '' : tab.view.webContents.getURL()
    if (url && url !== 'kairo://home' && url !== 'kairo://home/') {
      this.closedStack.push(url)
      if (this.closedStack.length > 20) this.closedStack.shift()
    }

    if (this.activeId === id) {
      this.win.contentView.removeChildView(tab.view)
      const fallback = this.tabs[Math.min(index, this.tabs.length - 1)]
      this.activeId = null
      if (fallback) this.activate(fallback.id)
    }

    tab.view.webContents.close()
    this.broadcastState()
  }

  closeOthers(id: string): void {
    this.tabs
      .filter((t) => t.id !== id)
      .map((t) => t.id)
      .forEach((otherId) => this.close(otherId))
  }

  reorder(orderedIds: string[]): void {
    const byId = new Map(this.tabs.map((t) => [t.id, t]))
    const reordered = orderedIds.map((tid) => byId.get(tid)).filter((t): t is Tab => !!t)
    const untouched = this.tabs.filter((t) => !orderedIds.includes(t.id))
    this.tabs.length = 0
    this.tabs.push(...reordered, ...untouched)
    this.broadcastState()
  }

  reopenLastClosed(): void {
    const url = this.closedStack.pop()
    if (url) this.create({ url, activate: true })
  }

  navigate(id: string, input: string): void {
    const tab = this.tabs.find((t) => t.id === id)
    if (!tab) return
    void tab.view.webContents.loadURL(resolveOmniboxInput(input))
  }

  goBack(id: string): void {
    const tab = this.tabs.find((t) => t.id === id)
    if (tab?.view.webContents.navigationHistory.canGoBack()) {
      tab.view.webContents.navigationHistory.goBack()
    }
  }

  goForward(id: string): void {
    const tab = this.tabs.find((t) => t.id === id)
    if (tab?.view.webContents.navigationHistory.canGoForward()) {
      tab.view.webContents.navigationHistory.goForward()
    }
  }

  reload(id: string): void {
    this.tabs.find((t) => t.id === id)?.view.webContents.reload()
  }

  stop(id: string): void {
    this.tabs.find((t) => t.id === id)?.view.webContents.stop()
  }

  getAll(): TabState[] {
    return this.tabs.map((t) => toTabState(t, t.id === this.activeId))
  }

  count(): number {
    return this.tabs.length
  }

  urls(): { url: string; title: string; isActive: boolean }[] {
    return this.tabs.map((t) => ({
      url: t.view.webContents.getURL(),
      title: t.view.webContents.getTitle(),
      isActive: t.id === this.activeId
    }))
  }

  /** Every tab's WebContents, for broadcasting app-wide events (e.g. theme changes). */
  allWebContents(): Electron.WebContents[] {
    return this.tabs.map((t) => t.view.webContents)
  }

  private showPageContextMenu(id: string, params: Electron.ContextMenuParams): void {
    const tab = this.tabs.find((t) => t.id === id)
    if (!tab) return
    const wc = tab.view.webContents

    const template: Electron.MenuItemConstructorOptions[] = [
      { label: 'Back', enabled: wc.navigationHistory.canGoBack(), click: () => this.goBack(id) },
      {
        label: 'Forward',
        enabled: wc.navigationHistory.canGoForward(),
        click: () => this.goForward(id)
      },
      { label: 'Reload', click: () => this.reload(id) },
      { type: 'separator' }
    ]

    if (params.linkURL) {
      template.push(
        { label: 'Open Link in New Tab', click: () => this.create({ url: params.linkURL, activate: true }) },
        { label: 'Copy Link', click: () => clipboard.writeText(params.linkURL) },
        { type: 'separator' }
      )
    }

    if (params.selectionText) {
      template.push(
        { label: 'Copy', click: () => clipboard.writeText(params.selectionText) },
        { type: 'separator' }
      )
    }

    template.push(
      { label: 'Copy Page URL', click: () => clipboard.writeText(wc.getURL()) },
      { type: 'separator' },
      { label: 'Inspect Element', click: () => wc.inspectElement(params.x, params.y) }
    )

    Menu.buildFromTemplate(template).popup({ window: this.win })
  }

  private broadcastState(): void {
    if (this.win.isDestroyed()) return
    this.win.webContents.send(IpcChannel.TabsStateChanged, this.getAll())
  }
}

function toTabState(tab: Tab, isActive: boolean): TabState {
  const wc = tab.view.webContents
  return {
    id: tab.id,
    url: wc.isDestroyed() ? '' : wc.getURL(),
    title: wc.isDestroyed() ? '' : wc.getTitle() || 'New Tab',
    favicon: wc.isDestroyed() ? null : extractFavicon(wc),
    isLoading: !wc.isDestroyed() && wc.isLoading(),
    canGoBack: !wc.isDestroyed() && wc.navigationHistory.canGoBack(),
    canGoForward: !wc.isDestroyed() && wc.navigationHistory.canGoForward(),
    isActive,
    isAudioPlaying: !wc.isDestroyed() && wc.isCurrentlyAudible(),
    isMuted: !wc.isDestroyed() && wc.isAudioMuted(),
    createdAt: tab.createdAt
  }
}

const faviconCache = new WeakMap<Electron.WebContents, string | null>()

function extractFavicon(wc: Electron.WebContents): string | null {
  return faviconCache.get(wc) ?? null
}

export function trackFavicon(wc: Electron.WebContents, urls: string[]): void {
  faviconCache.set(wc, urls[0] ?? null)
}

export { shell }
