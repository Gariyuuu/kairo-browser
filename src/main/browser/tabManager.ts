import { BrowserWindow, Menu, WebContentsView, clipboard, shell } from 'electron'
import { join } from 'node:path'
import { randomUUID } from 'node:crypto'
import { IpcChannel } from '@shared/constants/ipc'
import {
  SPLIT_GAP,
  TOOLBAR_HEIGHT_HORIZONTAL,
  TOOLBAR_HEIGHT_VERTICAL
} from '@shared/constants/layout'
import { ACCENT_PRESETS } from '@shared/types/storage'
import type { CreateTabOptions, TabState } from '@shared/types/tabs'
import type { SplitState, WorkspaceInfo } from '@shared/types/workspaces'
import { isNavigationAllowed, resolveOmniboxInput } from './navigation'
import { recordVisit } from '@main/storage/history'
import type { RestoredTabRecord } from '@main/storage/workspaces'

interface Tab {
  id: string
  workspaceId: string
  pinned: boolean
  activeInWorkspace: boolean
  createdAt: number
  lastActiveAt: number
  view: WebContentsView | null
  cachedUrl: string
  cachedTitle: string
  cachedFavicon: string | null
  blockedCount: number
}

const DEFAULT_SLEEP_CHECK_INTERVAL_MS = 60_000
const HOME_URLS = new Set(['kairo://home', 'kairo://home/'])

export class TabManager {
  private readonly win: BrowserWindow
  private tabs: Tab[] = []
  private workspaces: WorkspaceInfo[]
  private activeWorkspaceId: string
  private split: SplitState | null = null
  private readonly closedStack: string[] = []
  private leftInset = 0
  private tabLayout: 'horizontal' | 'vertical' = 'horizontal'
  private overlayDepth = 0
  private hiddenViews: WebContentsView[] = []
  private sleepAfterMinutes: number | null = 30
  private sleepChecker: ReturnType<typeof setInterval> | null = null
  /** Injected by main/ipc/handlers.ts once modes are wired up — kept as a
   * plain callback rather than importing the modes module directly so
   * TabManager doesn't need to know modes exist. Returns the matched
   * blocked domain + the mode that blocked it, or null if the URL is
   * allowed. */
  private navigationBlockChecker: (url: string) => { domain: string; modeId: string } | null =
    () => null

  constructor(win: BrowserWindow) {
    this.win = win
    const id = randomUUID()
    this.workspaces = [{ id, name: 'Home', color: ACCENT_PRESETS[0], position: 0 }]
    this.activeWorkspaceId = id
    this.win.on('resize', () => this.updateActiveBounds())
    this.sleepChecker = setInterval(() => this.checkIdleSleep(), DEFAULT_SLEEP_CHECK_INTERVAL_MS)
  }

  setNavigationBlockChecker(fn: (url: string) => { domain: string; modeId: string } | null): void {
    this.navigationBlockChecker = fn
  }

  /** Used by main/security/shields.ts to route a blocked webRequest (which
   * only knows a numeric Electron webContentsId) back to a real Tab. */
  tabIdForWebContentsId(wcId: number): string | null {
    return this.tabs.find((t) => t.view?.webContents.id === wcId)?.id ?? null
  }

  incrementBlockedCount(tabId: string): void {
    const tab = this.tabs.find((t) => t.id === tabId)
    if (tab) tab.blockedCount++
  }

  getBlockedCount(tabId: string): number {
    return this.tabs.find((t) => t.id === tabId)?.blockedCount ?? 0
  }

  /** `will-navigate` doesn't fire for loadURL() calls we make ourselves (URL
   * bar entry, tab creation) — only for renderer/page-initiated navigation —
   * so this must be applied at every loadURL call site that can originate
   * from user input, not just the will-navigate listener. */
  private applyBlockCheck(url: string): string {
    const blocked = this.navigationBlockChecker(url)
    if (!blocked) return url
    const params = new URLSearchParams({ domain: blocked.domain, url, modeId: blocked.modeId })
    return `kairo://blocked?${params.toString()}`
  }

  dispose(): void {
    if (this.sleepChecker) clearInterval(this.sleepChecker)
  }

  // ---------------------------------------------------------------- layout

  private get topInset(): number {
    return this.tabLayout === 'vertical' ? TOOLBAR_HEIGHT_VERTICAL : TOOLBAR_HEIGHT_HORIZONTAL
  }

  private contentRegion(): Electron.Rectangle {
    const [width = 0, height = 0] = this.win.getContentSize()
    return {
      x: this.leftInset,
      y: this.topInset,
      width: Math.max(0, width - this.leftInset),
      height: Math.max(0, height - this.topInset)
    }
  }

  private boundsFor(role: 'primary' | 'secondary' | 'full'): Electron.Rectangle {
    const region = this.contentRegion()
    if (role === 'full' || !this.split) return region
    const leftWidth = Math.floor(region.width * this.split.ratio) - SPLIT_GAP / 2
    if (role === 'primary') {
      return { x: region.x, y: region.y, width: leftWidth, height: region.height }
    }
    const rightX = region.x + leftWidth + SPLIT_GAP
    return {
      x: rightX,
      y: region.y,
      width: Math.max(0, region.width - leftWidth - SPLIT_GAP),
      height: region.height
    }
  }

  private updateActiveBounds(): void {
    const primary = this.activeTab()
    primary?.view?.setBounds(this.boundsFor(this.split ? 'primary' : 'full'))
    if (this.split) {
      const secondary = this.tabs.find((t) => t.id === this.split!.secondaryTabId)
      secondary?.view?.setBounds(this.boundsFor('secondary'))
    }
  }

  setLeftInset(px: number): void {
    this.leftInset = Math.max(0, px)
    this.updateActiveBounds()
  }

  setTabLayout(layout: 'horizontal' | 'vertical'): void {
    this.tabLayout = layout
    this.updateActiveBounds()
  }

  /**
   * Full-viewport chrome overlays (OnboardingTour, TabUniverse, AISidebar)
   * are `position: fixed` DOM rendered in this window's own webContents —
   * but a tab's WebContentsView is a separate native layer Electron
   * composites on top of it within the content region. No CSS z-index can
   * paint the chrome's own DOM above that layer, so those overlays are
   * invisible (or, per the fullscreen-video repro, fully covered) whenever
   * a tab occupies that space. Call with `true` while such an overlay is
   * open to actually detach the active (and split secondary) tab view so
   * the chrome underneath becomes visible, `false` when it closes.
   * Depth-counted so two overlays opening/closing don't fight over
   * restoring the tab view. Known limitation: if the active tab changes
   * while an overlay is open (e.g. a Cmd+1 workspace switch), normal
   * tab-switch logic re-attaches the new tab's view immediately, which
   * would show through the still-open overlay — none of the three current
   * overlays are designed to stay open across a tab switch, so this isn't
   * handled specially.
   */
  setOverlayVisible(visible: boolean): void {
    if (visible) {
      this.overlayDepth++
      if (this.overlayDepth > 1) return
      const active = this.activeTab()
      if (active?.view) {
        this.win.contentView.removeChildView(active.view)
        this.hiddenViews.push(active.view)
      }
      if (this.split) {
        const secondary = this.tabs.find((t) => t.id === this.split!.secondaryTabId)
        if (secondary?.view) {
          this.win.contentView.removeChildView(secondary.view)
          this.hiddenViews.push(secondary.view)
        }
      }
    } else {
      this.overlayDepth = Math.max(0, this.overlayDepth - 1)
      if (this.overlayDepth > 0) return
      for (const view of this.hiddenViews) this.win.contentView.addChildView(view)
      this.hiddenViews = []
    }
  }

  setSleepAfterMinutes(minutes: number | null): void {
    this.sleepAfterMinutes = minutes
  }

  getSleepAfterMinutes(): number | null {
    return this.sleepAfterMinutes
  }

  /** Real OS process id for a tab's WebContentsView, for matching against
   * `app.getAppMetrics()` in main/performance/metrics.ts. null for a
   * sleeping tab (no view, no process) or an unknown tab id. */
  getOSProcessId(tabId: string): number | null {
    const tab = this.tabs.find((t) => t.id === tabId)
    if (!tab?.view || tab.view.webContents.isDestroyed()) return null
    return tab.view.webContents.getOSProcessId()
  }

  /** Real extracted page text for AI context-sharing (Phase 10) — never a
   * summary or fabrication, just the actual visible text of the actual
   * page, truncated by the caller. null for a sleeping tab or unknown id. */
  async extractPageText(tabId: string): Promise<{ url: string; title: string; text: string } | null> {
    const tab = this.tabs.find((t) => t.id === tabId)
    if (!tab?.view || tab.view.webContents.isDestroyed()) return null
    const wc = tab.view.webContents
    const text: string = await wc
      .executeJavaScript('document.body ? document.body.innerText : ""')
      .catch(() => '')
    return { url: wc.getURL(), title: wc.getTitle(), text }
  }

  // ------------------------------------------------------------ workspaces

  private activeTab(): Tab | undefined {
    return this.tabs.find((t) => t.workspaceId === this.activeWorkspaceId && t.activeInWorkspace)
  }

  getWorkspaces(): WorkspaceInfo[] {
    return this.workspaces
  }

  getActiveWorkspaceId(): string {
    return this.activeWorkspaceId
  }

  /** Only valid before any tabs exist — replaces the default "Home" workspace
   * seeded by the constructor with persisted ones on startup. */
  hydrateWorkspaces(workspaces: WorkspaceInfo[], activeWorkspaceId: string): void {
    if (workspaces.length === 0) return
    this.workspaces = workspaces
    this.activeWorkspaceId = workspaces.some((w) => w.id === activeWorkspaceId)
      ? activeWorkspaceId
      : workspaces[0]!.id
  }

  createWorkspace(name: string): WorkspaceInfo {
    const color = ACCENT_PRESETS[this.workspaces.length % ACCENT_PRESETS.length] ?? ACCENT_PRESETS[0]
    const workspace: WorkspaceInfo = { id: randomUUID(), name, color, position: this.workspaces.length }
    this.workspaces.push(workspace)
    this.broadcastWorkspaces()
    return workspace
  }

  renameWorkspace(id: string, name: string): void {
    const ws = this.workspaces.find((w) => w.id === id)
    if (ws) {
      ws.name = name
      this.broadcastWorkspaces()
    }
  }

  setWorkspaceColor(id: string, color: string): void {
    const ws = this.workspaces.find((w) => w.id === id)
    if (ws) {
      ws.color = color
      this.broadcastWorkspaces()
    }
  }

  deleteWorkspace(id: string): void {
    if (this.workspaces.length <= 1) return
    const wasActive = id === this.activeWorkspaceId
    this.tabs.filter((t) => t.workspaceId === id).forEach((t) => this.closeInternal(t.id))
    this.workspaces = this.workspaces.filter((w) => w.id !== id)
    if (wasActive) {
      const next = this.workspaces[0]
      if (next) this.switchWorkspace(next.id)
    }
    this.broadcastWorkspaces()
  }

  switchWorkspace(id: string): void {
    if (id === this.activeWorkspaceId || !this.workspaces.some((w) => w.id === id)) return

    for (const t of this.tabs.filter((t) => t.workspaceId === this.activeWorkspaceId && t.view)) {
      this.sleepTabInternal(t)
    }
    if (this.split) this.closeSplit()

    this.activeWorkspaceId = id

    const target =
      this.tabs.find((t) => t.workspaceId === id && t.activeInWorkspace) ??
      this.tabs.find((t) => t.workspaceId === id)

    if (target) {
      target.activeInWorkspace = true
      this.wakeAndAttach(target)
    } else {
      this.create({ workspaceId: id, url: 'kairo://home', activate: true })
    }

    this.broadcastState()
    this.broadcastWorkspaces()
  }

  // -------------------------------------------------------------- creation

  private createView(tab: Tab): WebContentsView {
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
      console.error('[kairo] render-process-gone', tab.id, details)
    })
    wc.on('did-fail-load', (_e, errorCode, errorDescription, validatedURL, isMainFrame) => {
      // -3 is ERR_ABORTED — fires on ordinary cancelled navigations (a
      // redirect superseding the original request, the user navigating
      // away before a slow load finishes) and is not a real failure the
      // user needs to see. Guard against validatedURL already being our
      // own error page so a persistently-broken kairo:// page can't loop.
      if (!isMainFrame || errorCode === -3 || validatedURL.startsWith('kairo://load-error')) return
      const params = new URLSearchParams({
        url: validatedURL,
        code: String(errorCode),
        description: errorDescription || 'Failed to load'
      })
      void wc.loadURL(`kairo://load-error?${params.toString()}`)
    })
    wc.setWindowOpenHandler(({ url }) => {
      this.create({ url, workspaceId: tab.workspaceId, activate: true })
      return { action: 'deny' }
    })
    wc.on('will-navigate', (event, url) => {
      if (!isNavigationAllowed(url)) {
        event.preventDefault()
        return
      }
      const blocked = this.navigationBlockChecker(url)
      if (blocked) {
        event.preventDefault()
        const params = new URLSearchParams({ domain: blocked.domain, url, modeId: blocked.modeId })
        void wc.loadURL(`kairo://blocked?${params.toString()}`)
      }
    })
    wc.on('context-menu', (_event, params) => this.showPageContextMenu(tab.id, params))

    wc.on('page-title-updated', () => {
      tab.cachedTitle = wc.getTitle()
      this.broadcastState()
    })
    wc.on('page-favicon-updated', (_event, favicons) => {
      tab.cachedFavicon = favicons[0] ?? null
      this.broadcastState()
    })
    wc.on('did-start-loading', () => {
      tab.blockedCount = 0
      this.broadcastState()
    })
    wc.on('did-stop-loading', () => {
      tab.cachedUrl = wc.isDestroyed() ? tab.cachedUrl : wc.getURL()
      this.broadcastState()
      if (!wc.isDestroyed()) recordVisit(wc.getURL(), wc.getTitle(), tab.cachedFavicon)
    })
    wc.on('did-navigate', (_e, url) => {
      if (url) tab.cachedUrl = url
      this.broadcastState()
    })
    wc.on('did-navigate-in-page', (_e, url) => {
      if (url) tab.cachedUrl = url
      this.broadcastState()
    })
    wc.on('audio-state-changed', () => this.broadcastState())

    return view
  }

  create(options: CreateTabOptions = {}): string {
    const workspaceId = options.workspaceId ?? this.activeWorkspaceId
    const id = randomUUID()
    const url = this.applyBlockCheck(resolveOmniboxInput(options.url ?? 'kairo://home'))

    const tab: Tab = {
      id,
      workspaceId,
      pinned: options.pinned ?? false,
      activeInWorkspace: false,
      createdAt: Date.now(),
      lastActiveAt: Date.now(),
      view: null,
      cachedUrl: url,
      cachedTitle: '',
      cachedFavicon: null,
      blockedCount: 0
    }
    tab.view = this.createView(tab)
    this.tabs.push(tab)
    void tab.view.webContents.loadURL(url)

    if (options.activate !== false) {
      this.activate(id)
    } else {
      this.broadcastState()
    }

    return id
  }

  duplicate(id: string): string | null {
    const tab = this.tabs.find((t) => t.id === id)
    if (!tab) return null
    const url = this.liveUrl(tab)
    return this.create({ url, workspaceId: tab.workspaceId, activate: true })
  }

  /** Prefers the live URL, but falls back to the last-known cachedUrl
   * whenever getURL() comes back empty — e.g. mid-navigation, or during
   * window teardown when the native view can already be gone even though
   * the JS wrapper isn't marked destroyed yet. Losing the URL entirely at
   * exactly the moment we're persisting session state would be a silent
   * data-loss bug, not a cosmetic one. */
  private liveUrl(tab: Tab): string {
    if (tab.view && !tab.view.webContents.isDestroyed()) {
      const url = tab.view.webContents.getURL()
      if (url) return url
    }
    return tab.cachedUrl
  }

  // ---------------------------------------------------------- sleep / wake

  private wakeAndAttach(tab: Tab): void {
    if (!tab.view) {
      tab.view = this.createView(tab)
      void tab.view.webContents.loadURL(tab.cachedUrl)
    }
    this.win.contentView.addChildView(tab.view)
    tab.view.setBounds(this.boundsFor(this.split?.secondaryTabId === tab.id ? 'secondary' : this.split ? 'primary' : 'full'))
    tab.lastActiveAt = Date.now()
  }

  private sleepTabInternal(tab: Tab): void {
    if (!tab.view) return
    this.win.contentView.removeChildView(tab.view)
    if (!tab.view.webContents.isDestroyed()) {
      tab.cachedUrl = tab.view.webContents.getURL()
      tab.cachedTitle = tab.view.webContents.getTitle()
      tab.view.webContents.close()
    }
    tab.view = null
  }

  sleepTab(id: string): void {
    const tab = this.tabs.find((t) => t.id === id)
    if (!tab || tab.activeInWorkspace) return
    this.sleepTabInternal(tab)
    this.broadcastState()
  }

  private checkIdleSleep(): void {
    if (this.sleepAfterMinutes == null) return
    const thresholdMs = this.sleepAfterMinutes * 60_000
    const now = Date.now()
    let changed = false
    for (const tab of this.tabs) {
      if (!tab.view || tab.pinned) continue
      if (tab.workspaceId === this.activeWorkspaceId && tab.activeInWorkspace) continue
      if (this.split && (tab.id === this.split.primaryTabId || tab.id === this.split.secondaryTabId)) continue
      if (!tab.view.webContents.isDestroyed() && tab.view.webContents.isCurrentlyAudible()) continue
      if (now - tab.lastActiveAt > thresholdMs) {
        this.sleepTabInternal(tab)
        changed = true
      }
    }
    if (changed) this.broadcastState()
  }

  // --------------------------------------------------------------- pinning

  setPinned(id: string, pinned: boolean): void {
    const tab = this.tabs.find((t) => t.id === id)
    if (tab) {
      tab.pinned = pinned
      this.broadcastState()
    }
  }

  // ------------------------------------------------------------- activate

  activate(id: string): void {
    const tab = this.tabs.find((t) => t.id === id)
    if (!tab) return

    const switchingWorkspace = tab.workspaceId !== this.activeWorkspaceId
    if (switchingWorkspace) {
      for (const t of this.tabs.filter((t) => t.workspaceId === this.activeWorkspaceId && t.view)) {
        this.sleepTabInternal(t)
      }
      if (this.split) this.closeSplit()
      this.activeWorkspaceId = tab.workspaceId
    } else {
      const prevActive = this.tabs.find(
        (t) => t.workspaceId === tab.workspaceId && t.activeInWorkspace && t.id !== id
      )
      if (prevActive?.view) this.win.contentView.removeChildView(prevActive.view)
      if (this.split && this.split.primaryTabId !== id) this.closeSplit()
    }

    for (const t of this.tabs) {
      if (t.workspaceId === tab.workspaceId) t.activeInWorkspace = t.id === id
    }

    this.wakeAndAttach(tab)
    this.broadcastState()
    if (switchingWorkspace) this.broadcastWorkspaces()
  }

  private closeInternal(id: string): void {
    const tab = this.tabs.find((t) => t.id === id)
    if (!tab) return
    const workspaceSiblings = this.tabs.filter((t) => t.workspaceId === tab.workspaceId)
    const posInWorkspace = workspaceSiblings.findIndex((t) => t.id === id)

    const closedUrl = this.liveUrl(tab)
    if (closedUrl && !HOME_URLS.has(closedUrl)) {
      this.closedStack.push(closedUrl)
      if (this.closedStack.length > 20) this.closedStack.shift()
    }

    if (this.split?.secondaryTabId === id) {
      if (tab.view) this.win.contentView.removeChildView(tab.view)
      this.split = null
      this.broadcastSplitState()
    }

    if (tab.view) {
      if (tab.activeInWorkspace) this.win.contentView.removeChildView(tab.view)
      if (!tab.view.webContents.isDestroyed()) tab.view.webContents.close()
    }

    this.tabs = this.tabs.filter((t) => t.id !== id)

    if (tab.activeInWorkspace) {
      const remaining = workspaceSiblings.filter((t) => t.id !== id)
      const fallback = remaining[Math.min(posInWorkspace, remaining.length - 1)]
      if (fallback) {
        fallback.activeInWorkspace = true
        if (tab.workspaceId === this.activeWorkspaceId) this.wakeAndAttach(fallback)
      } else if (tab.workspaceId === this.activeWorkspaceId) {
        this.create({ workspaceId: tab.workspaceId, url: 'kairo://home', activate: true })
      }
    }
  }

  close(id: string): void {
    this.closeInternal(id)
    this.broadcastState()
  }

  closeOthers(id: string): void {
    const tab = this.tabs.find((t) => t.id === id)
    if (!tab) return
    this.tabs
      .filter((t) => t.workspaceId === tab.workspaceId && t.id !== id)
      .map((t) => t.id)
      .forEach((otherId) => this.closeInternal(otherId))
    this.broadcastState()
  }

  reorder(orderedIds: string[]): void {
    const ids = new Set(orderedIds)
    const reordered = orderedIds.map((id) => this.tabs.find((t) => t.id === id)).filter((t): t is Tab => !!t)
    let cursor = 0
    this.tabs = this.tabs.map((t) => (ids.has(t.id) ? reordered[cursor++]! : t))
    this.broadcastState()
  }

  reopenLastClosed(): void {
    const url = this.closedStack.pop()
    if (url) this.create({ url, activate: true })
  }

  // ------------------------------------------------------------- split view

  openSplit(secondaryTabId: string, ratio = 0.5): void {
    const primary = this.activeTab()
    const secondary = this.tabs.find((t) => t.id === secondaryTabId)
    if (!primary || !secondary || primary.id === secondary.id) return
    if (secondary.workspaceId !== this.activeWorkspaceId) return

    this.split = { primaryTabId: primary.id, secondaryTabId: secondary.id, ratio }
    this.wakeAndAttach(secondary)
    primary.view?.setBounds(this.boundsFor('primary'))
    this.broadcastSplitState()
  }

  closeSplit(): void {
    if (!this.split) return
    const secondary = this.tabs.find((t) => t.id === this.split!.secondaryTabId)
    if (secondary?.view) this.win.contentView.removeChildView(secondary.view)
    this.split = null
    const primary = this.activeTab()
    primary?.view?.setBounds(this.boundsFor('full'))
    this.broadcastSplitState()
  }

  getSplitState(): SplitState | null {
    return this.split
  }

  // ----------------------------------------------------------- navigation

  navigate(id: string, input: string): void {
    const tab = this.tabs.find((t) => t.id === id)
    if (!tab?.view) return
    void tab.view.webContents.loadURL(this.applyBlockCheck(resolveOmniboxInput(input)))
  }

  goBack(id: string): void {
    const tab = this.tabs.find((t) => t.id === id)
    if (tab?.view?.webContents.navigationHistory.canGoBack()) {
      tab.view.webContents.navigationHistory.goBack()
    }
  }

  goForward(id: string): void {
    const tab = this.tabs.find((t) => t.id === id)
    if (tab?.view?.webContents.navigationHistory.canGoForward()) {
      tab.view.webContents.navigationHistory.goForward()
    }
  }

  reload(id: string): void {
    this.tabs.find((t) => t.id === id)?.view?.webContents.reload()
  }

  stop(id: string): void {
    this.tabs.find((t) => t.id === id)?.view?.webContents.stop()
  }

  // ----------------------------------------------------------------- reads

  getAll(): TabState[] {
    return this.tabs.filter((t) => t.workspaceId === this.activeWorkspaceId).map(toTabState)
  }

  getAllAcrossWorkspaces(): TabState[] {
    return this.tabs.map(toTabState)
  }

  count(): number {
    return this.tabs.length
  }

  /** Every awake tab's WebContents, for broadcasting app-wide events (e.g. theme changes). */
  allWebContents(): Electron.WebContents[] {
    return this.tabs.filter((t) => t.view).map((t) => t.view!.webContents)
  }

  snapshotForPersistence(): RestoredTabRecord[] {
    return this.tabs.map((t) => ({
      id: t.id,
      workspaceId: t.workspaceId,
      url: this.liveUrl(t),
      title: t.view && !t.view.webContents.isDestroyed() ? t.view.webContents.getTitle() : t.cachedTitle,
      pinned: t.pinned,
      isActive: t.activeInWorkspace
    }))
  }

  restoreTabs(records: RestoredTabRecord[]): void {
    for (const rec of records) {
      this.tabs.push({
        id: rec.id,
        workspaceId: rec.workspaceId,
        pinned: rec.pinned,
        activeInWorkspace: false,
        createdAt: Date.now(),
        lastActiveAt: Date.now(),
        view: null,
        cachedUrl: rec.url,
        cachedTitle: rec.title,
        cachedFavicon: null,
        blockedCount: 0
      })
    }

    const activeWsTabs = this.tabs.filter((t) => t.workspaceId === this.activeWorkspaceId)
    const target = activeWsTabs.find((t) => records.find((r) => r.id === t.id)?.isActive) ?? activeWsTabs[0]
    if (target) {
      target.activeInWorkspace = true
      this.wakeAndAttach(target)
      this.broadcastState()
    } else {
      this.create({ workspaceId: this.activeWorkspaceId, url: 'kairo://home', activate: true })
    }
  }

  // ------------------------------------------------------------- broadcast

  private showPageContextMenu(id: string, params: Electron.ContextMenuParams): void {
    const tab = this.tabs.find((t) => t.id === id)
    if (!tab?.view) return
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
        {
          label: 'Open Link in New Tab',
          click: () => this.create({ url: params.linkURL, workspaceId: tab.workspaceId, activate: true })
        },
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

  private broadcastWorkspaces(): void {
    if (this.win.isDestroyed()) return
    this.win.webContents.send(IpcChannel.WorkspacesChanged, this.workspaces, this.activeWorkspaceId)
  }

  private broadcastSplitState(): void {
    if (this.win.isDestroyed()) return
    this.win.webContents.send(IpcChannel.TabsSplitStateChanged, this.split)
  }
}

function toTabState(tab: Tab): TabState {
  const wc = tab.view?.webContents
  const alive = !!wc && !wc.isDestroyed()
  return {
    id: tab.id,
    workspaceId: tab.workspaceId,
    url: (alive ? wc.getURL() : '') || tab.cachedUrl,
    title: (alive ? wc.getTitle() : tab.cachedTitle) || 'New Tab',
    favicon: tab.cachedFavicon,
    isLoading: alive && wc.isLoading(),
    canGoBack: alive && wc.navigationHistory.canGoBack(),
    canGoForward: alive && wc.navigationHistory.canGoForward(),
    isActive: tab.activeInWorkspace,
    isAudioPlaying: alive && wc.isCurrentlyAudible(),
    isMuted: alive && wc.isAudioMuted(),
    isPinned: tab.pinned,
    isSleeping: !tab.view,
    createdAt: tab.createdAt,
    blockedCount: tab.blockedCount
  }
}

export { shell }
