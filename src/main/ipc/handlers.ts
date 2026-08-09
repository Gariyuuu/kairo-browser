import { ipcMain, powerMonitor, shell } from 'electron'
import { IpcChannel } from '@shared/constants/ipc'
import { SIDEBAR_WIDTH_COLLAPSED, SIDEBAR_WIDTH_EXPANDED } from '@shared/constants/layout'
import type { CreateTabOptions } from '@shared/types/tabs'
import type { KairoSettings } from '@shared/types/storage'
import type { ProjectInfo, ProjectOverride } from '@shared/types/projects'
import type { ModeUpdatePatch } from '@shared/types/modes'
import type { ThemeUpdatePatch } from '@shared/types/themes'
import { TIME_THEME_SCHEDULE } from '@shared/types/themes'
import type { ManagedPermission, PermissionState, ShieldsStats } from '@shared/types/privacy'
import { BATTERY_SAVER_SLEEP_MINUTES } from '@shared/types/performance'
import { getPulseSnapshot } from '@main/performance/metrics'
import type { AIConfigPatch, AIMessage } from '@shared/types/ai'
import { AI_CONTEXT_MAX_CHARS } from '@shared/types/ai'
import * as aiConfig from '@main/storage/aiConfig'
import * as aiConversations from '@main/storage/aiConversations'
import { streamChatCompletion } from '@main/ai/openAICompatibleProvider'
import type { KairoWindow } from '@main/browser/windowManager'
import { installApplicationMenu } from '@main/browser/menu'
import {
  broadcastSettings,
  broadcastProjectsChanged,
  broadcastModesChanged,
  broadcastThemesChanged,
  broadcastAiConversationsChanged
} from '@main/browser/broadcast'
import * as history from '@main/storage/history'
import * as bookmarks from '@main/storage/bookmarks'
import * as downloads from '@main/storage/downloads'
import * as settings from '@main/storage/settings'
import * as modesStore from '@main/storage/modes'
import * as themesStore from '@main/storage/themes'
import * as siteShields from '@main/storage/siteShields'
import * as customBlocklist from '@main/storage/customBlocklist'
import { openDownload, showDownloadInFolder } from '@main/downloads/downloadManager'
import * as projectsService from '@main/projects/service'
import * as projectActions from '@main/projects/actions'
import { getFullReadme } from '@main/projects/discovery'
import { getRecentCommits } from '@main/projects/git'
import { startDevServer, stopDevServer, getDevServerLog } from '@main/projects/devServers'
import { setOverride } from '@main/storage/projectOverrides'

const ALLOWED_EXTERNAL_PROTOCOLS = new Set(['http:', 'https:', 'mailto:'])

function safeOrigin(url: string): string | null {
  try {
    return new URL(url).origin
  } catch {
    return null
  }
}

export function registerIpcHandlers(kairoWindow: KairoWindow): void {
  const { win, tabs } = kairoWindow

  // Tabs
  ipcMain.handle(IpcChannel.TabsCreate, (_e, options: CreateTabOptions) => tabs.create(options))
  ipcMain.handle(IpcChannel.TabsClose, (_e, id: string) => tabs.close(id))
  ipcMain.handle(IpcChannel.TabsActivate, (_e, id: string) => tabs.activate(id))
  ipcMain.handle(IpcChannel.TabsNavigate, (_e, id: string, url: string) => tabs.navigate(id, url))
  ipcMain.handle(IpcChannel.TabsGoBack, (_e, id: string) => tabs.goBack(id))
  ipcMain.handle(IpcChannel.TabsGoForward, (_e, id: string) => tabs.goForward(id))
  ipcMain.handle(IpcChannel.TabsReload, (_e, id: string) => tabs.reload(id))
  ipcMain.handle(IpcChannel.TabsStop, (_e, id: string) => tabs.stop(id))
  ipcMain.handle(IpcChannel.TabsGetAll, () => tabs.getAll())
  ipcMain.handle(IpcChannel.TabsGetAllAcrossWorkspaces, () => tabs.getAllAcrossWorkspaces())
  ipcMain.handle(IpcChannel.TabsDuplicate, (_e, id: string) => tabs.duplicate(id))
  ipcMain.handle(IpcChannel.TabsCloseOthers, (_e, id: string) => tabs.closeOthers(id))
  ipcMain.handle(IpcChannel.TabsReorder, (_e, orderedIds: string[]) => tabs.reorder(orderedIds))
  ipcMain.handle(IpcChannel.TabsSetPinned, (_e, id: string, pinned: boolean) => tabs.setPinned(id, pinned))
  ipcMain.handle(IpcChannel.TabsSleep, (_e, id: string) => tabs.sleepTab(id))
  ipcMain.handle(IpcChannel.TabsOpenSplit, (_e, secondaryTabId: string, ratio?: number) =>
    tabs.openSplit(secondaryTabId, ratio)
  )
  ipcMain.handle(IpcChannel.TabsCloseSplit, () => tabs.closeSplit())
  ipcMain.handle(IpcChannel.TabsGetSplitState, () => tabs.getSplitState())
  ipcMain.handle(IpcChannel.TabsSetOverlayVisible, (_e, visible: boolean) =>
    tabs.setOverlayVisible(visible)
  )

  // Workspaces
  const refreshMenu = (): void => installApplicationMenu(win, tabs)
  ipcMain.handle(IpcChannel.WorkspacesGetAll, () => tabs.getWorkspaces())
  ipcMain.handle(IpcChannel.WorkspacesGetActive, () => tabs.getActiveWorkspaceId())
  ipcMain.handle(IpcChannel.WorkspacesCreate, (_e, name: string) => {
    const ws = tabs.createWorkspace(name)
    refreshMenu()
    return ws
  })
  ipcMain.handle(IpcChannel.WorkspacesRename, (_e, id: string, name: string) => {
    tabs.renameWorkspace(id, name)
    refreshMenu()
  })
  ipcMain.handle(IpcChannel.WorkspacesSetColor, (_e, id: string, color: string) =>
    tabs.setWorkspaceColor(id, color)
  )
  ipcMain.handle(IpcChannel.WorkspacesDelete, (_e, id: string) => {
    tabs.deleteWorkspace(id)
    refreshMenu()
  })
  ipcMain.handle(IpcChannel.WorkspacesSwitch, (_e, id: string) => {
    tabs.switchWorkspace(id)
    refreshMenu()
  })

  // Modes — a thin layer over Workspaces: each mode is bound to one
  // workspace (created lazily on first activation, not at seed time) so
  // per-mode tab memory comes for free from the existing workspace sleep/
  // wake machinery. "Active mode" is deliberately not tracked as separate
  // state — it's derived by matching a mode's workspaceId against
  // tabs.getActiveWorkspaceId(), so it can never desync from reality.
  modesStore.seedBuiltInModesIfEmpty()

  function checkNavigationBlock(url: string): { domain: string; modeId: string } | null {
    const activeWorkspaceId = tabs.getActiveWorkspaceId()
    const mode = modesStore
      .getAllModes()
      .find((m) => m.workspaceId === activeWorkspaceId && m.distractionBlockingEnabled)
    if (!mode) return null
    let hostname: string
    try {
      hostname = new URL(url).hostname
    } catch {
      return null
    }
    const matched = mode.blockedDomains.find(
      (d) => hostname === d || hostname.endsWith(`.${d}`)
    )
    return matched ? { domain: matched, modeId: mode.id } : null
  }
  tabs.setNavigationBlockChecker(checkNavigationBlock)

  ipcMain.handle(IpcChannel.ModesGetAll, () => modesStore.getAllModes())
  ipcMain.handle(IpcChannel.ModesCreate, (_e, name: string) => {
    const mode = modesStore.createMode(name)
    broadcastModesChanged(kairoWindow)
    return mode
  })
  ipcMain.handle(IpcChannel.ModesUpdate, (_e, id: string, patch: ModeUpdatePatch) => {
    const mode = modesStore.updateMode(id, patch)
    broadcastModesChanged(kairoWindow)
    return mode
  })
  ipcMain.handle(IpcChannel.ModesDelete, (_e, id: string) => {
    modesStore.deleteMode(id)
    broadcastModesChanged(kairoWindow)
  })
  ipcMain.handle(IpcChannel.ModesActivate, (_e, id: string) => {
    const mode = modesStore.getMode(id)
    if (!mode) return null

    let workspaceId = mode.workspaceId
    if (!workspaceId) {
      workspaceId = tabs.createWorkspace(mode.name).id
      modesStore.updateMode(id, { workspaceId })
    }
    tabs.switchWorkspace(workspaceId)
    refreshMenu()

    settings.setSetting('accent', mode.accent)
    broadcastSettings(kairoWindow, settings.getSettings())
    broadcastModesChanged(kairoWindow)

    return modesStore.getMode(id)
  })

  // Themes (Prism) — a theme is a named bundle of accent/secondary accent,
  // surface opacity, border brightness, radius, animation intensity, font
  // scale, and background, applied app-wide by the renderer's theme engine.
  // Only settings.themeId is authoritative for "which theme is active" —
  // there's no separate "active" flag on the row itself.
  themesStore.seedBuiltInThemesIfEmpty()

  ipcMain.handle(IpcChannel.ThemesGetAll, () => themesStore.getAllThemes())
  ipcMain.handle(IpcChannel.ThemesCreate, (_e, name: string) => {
    const theme = themesStore.createTheme(name)
    broadcastThemesChanged(kairoWindow)
    return theme
  })
  ipcMain.handle(IpcChannel.ThemesUpdate, (_e, id: string, patch: ThemeUpdatePatch) => {
    const theme = themesStore.updateTheme(id, patch)
    broadcastThemesChanged(kairoWindow)
    return theme
  })
  ipcMain.handle(IpcChannel.ThemesDelete, (_e, id: string) => {
    themesStore.deleteTheme(id)
    if (settings.getSettings().themeId === id) {
      settings.setSetting('themeId', null)
      broadcastSettings(kairoWindow, settings.getSettings())
    }
    broadcastThemesChanged(kairoWindow)
  })
  ipcMain.handle(IpcChannel.ThemesActivate, (_e, id: string | null) => {
    if (id !== null && !themesStore.getTheme(id)) return null
    settings.setSetting('themeId', id)
    broadcastSettings(kairoWindow, settings.getSettings())
    return id ? themesStore.getTheme(id) : null
  })

  // Time-based automatic theme switching (spec section 19) — off by default
  // via KairoSettings.timeBasedThemeEnabled. Checked once at startup and
  // then every minute; only actually changes settings.themeId when the
  // resolved slot's theme differs from what's currently active, so it never
  // fights a manual activation mid-slot.
  function resolveTimeSlotThemeName(now: Date): string | null {
    const sorted = [...TIME_THEME_SCHEDULE].sort((a, b) => a.hour - b.hour)
    const hour = now.getHours()
    let current = sorted[sorted.length - 1]!
    for (const slot of sorted) {
      if (slot.hour <= hour) current = slot
    }
    return current.themeName
  }
  function runTimeBasedThemeCheck(): void {
    const current = settings.getSettings()
    if (!current.timeBasedThemeEnabled) return
    const themeName = resolveTimeSlotThemeName(new Date())
    const targetId = themeName ? (themesStore.getThemeByName(themeName)?.id ?? null) : null
    if (targetId !== current.themeId) {
      settings.setSetting('themeId', targetId)
      broadcastSettings(kairoWindow, settings.getSettings())
    }
  }
  runTimeBasedThemeCheck()
  const timeThemeChecker = setInterval(runTimeBasedThemeCheck, 60_000)
  win.on('closed', () => clearInterval(timeThemeChecker))

  // Shields (Phase 8 — privacy): request blocking is registered globally in
  // main/index.ts against session.defaultSession; these handlers only
  // expose/mutate the real per-tab counter and per-origin settings it reads.
  ipcMain.handle(IpcChannel.ShieldsGetStats, (_e, tabId: string): ShieldsStats => {
    const tab = tabs.getAll().find((t) => t.id === tabId) ?? tabs.getAllAcrossWorkspaces().find((t) => t.id === tabId)
    const origin = tab ? safeOrigin(tab.url) : null
    return {
      tabId,
      origin,
      trackersEnabled: origin ? siteShields.isTrackersEnabledForOrigin(origin) : true,
      blockedCount: tabs.getBlockedCount(tabId)
    }
  })
  ipcMain.handle(IpcChannel.ShieldsSetTrackersEnabled, (_e, origin: string, enabled: boolean) => {
    siteShields.setTrackersEnabledForOrigin(origin, enabled)
  })
  ipcMain.handle(IpcChannel.ShieldsGetSitePermissions, (_e, origin: string) =>
    siteShields.getAllPermissionOverrides(origin)
  )
  ipcMain.handle(
    IpcChannel.ShieldsSetSitePermission,
    (_e, origin: string, permission: ManagedPermission, state: PermissionState | null) => {
      siteShields.setPermissionOverride(origin, permission, state)
    }
  )
  ipcMain.handle(IpcChannel.ShieldsGetCustomDomains, () => customBlocklist.getCustomBlockedDomains())
  ipcMain.handle(IpcChannel.ShieldsAddCustomDomain, (_e, domain: string) =>
    customBlocklist.addCustomBlockedDomain(domain)
  )
  ipcMain.handle(IpcChannel.ShieldsRemoveCustomDomain, (_e, domain: string) =>
    customBlocklist.removeCustomBlockedDomain(domain)
  )

  // Window chrome
  ipcMain.handle(IpcChannel.WindowMinimize, () => win.minimize())
  ipcMain.handle(IpcChannel.WindowMaximize, () => {
    if (win.isMaximized()) win.unmaximize()
    else win.maximize()
  })
  ipcMain.handle(IpcChannel.WindowClose, () => win.close())

  // History
  ipcMain.handle(IpcChannel.HistoryGetRecent, (_e, limit?: number) =>
    history.getRecentHistory(limit)
  )
  ipcMain.handle(IpcChannel.HistorySearch, (_e, query: string) => history.searchHistory(query))
  ipcMain.handle(IpcChannel.HistoryClear, () => history.clearHistory())
  ipcMain.handle(IpcChannel.HistoryDeleteEntry, (_e, id: number) => history.deleteHistoryEntry(id))

  // Bookmarks
  ipcMain.handle(IpcChannel.BookmarksGetAll, () => bookmarks.getAllBookmarks())
  ipcMain.handle(
    IpcChannel.BookmarksAdd,
    (_e, url: string, title: string, favicon: string | null) =>
      bookmarks.addBookmark(url, title, favicon)
  )
  ipcMain.handle(IpcChannel.BookmarksRemove, (_e, url: string) => bookmarks.removeBookmark(url))
  ipcMain.handle(IpcChannel.BookmarksIsBookmarked, (_e, url: string) =>
    bookmarks.isBookmarked(url)
  )

  // Downloads
  ipcMain.handle(IpcChannel.DownloadsGetAll, () => downloads.getAllDownloads())
  ipcMain.handle(IpcChannel.DownloadsOpen, (_e, path: string) => openDownload(path))
  ipcMain.handle(IpcChannel.DownloadsShowInFolder, (_e, path: string) =>
    showDownloadInFolder(path)
  )

  // Pulse (Phase 9 — performance): Battery Saver forces a short sleep
  // timeout via Phase 5's real tab-sleeping mechanism, without ever
  // overwriting the user's own `sleepAfterMinutes` preference — only the
  // *effective* value TabManager is currently using changes, restored the
  // moment the saver turns off.
  function recomputeBatterySaver(): void {
    const s = settings.getSettings()
    const effective = s.autoBatterySaver ? powerMonitor.isOnBatteryPower() : s.batterySaverEnabled
    tabs.setSleepAfterMinutes(effective ? BATTERY_SAVER_SLEEP_MINUTES : s.sleepAfterMinutes)
    if (s.autoBatterySaver && s.batterySaverEnabled !== effective) {
      settings.setSetting('batterySaverEnabled', effective)
      broadcastSettings(kairoWindow, settings.getSettings())
    }
  }
  recomputeBatterySaver()
  powerMonitor.on('on-battery', recomputeBatterySaver)
  powerMonitor.on('on-ac', recomputeBatterySaver)

  ipcMain.handle(IpcChannel.PulseGetSnapshot, () => getPulseSnapshot(tabs))

  // Ask (Phase 10 — AI): one OpenAI-compatible provider adapter, real
  // safeStorage-encrypted key at rest, real streamed network calls — no
  // simulated responses anywhere in this path.
  ipcMain.handle(IpcChannel.AiGetConfig, () => aiConfig.getAIConfig())
  ipcMain.handle(IpcChannel.AiSetConfig, (_e, patch: AIConfigPatch) => aiConfig.setAIConfig(patch))
  ipcMain.handle(IpcChannel.AiExtractPageContext, async (_e, tabId: string) => {
    const extracted = await tabs.extractPageText(tabId)
    if (!extracted) return null
    return { ...extracted, text: extracted.text.slice(0, AI_CONTEXT_MAX_CHARS) }
  })
  ipcMain.handle(
    IpcChannel.AiSendMessage,
    async (event, requestId: string, messages: AIMessage[]) => {
      await streamChatCompletion(messages, (delta) => {
        if (!event.sender.isDestroyed()) {
          event.sender.send(IpcChannel.AiStreamChunk, requestId, delta)
        }
      })
    }
  )
  ipcMain.handle(IpcChannel.AiListConversations, () => aiConversations.listConversations())
  ipcMain.handle(IpcChannel.AiGetConversation, (_e, id: string) => aiConversations.getConversation(id))
  ipcMain.handle(
    IpcChannel.AiSaveConversation,
    (_e, id: string | null, title: string, messages: AIMessage[]) => {
      const summary = aiConversations.saveConversation(id, title, messages)
      broadcastAiConversationsChanged(kairoWindow)
      return summary
    }
  )
  ipcMain.handle(IpcChannel.AiDeleteConversation, (_e, id: string) => {
    aiConversations.deleteConversation(id)
    broadcastAiConversationsChanged(kairoWindow)
  })

  // Settings
  ipcMain.handle(IpcChannel.SettingsGet, () => settings.getSettings())
  ipcMain.handle(
    IpcChannel.SettingsSet,
    <K extends keyof KairoSettings>(_e: unknown, key: K, value: KairoSettings[K]) => {
      settings.setSetting(key, value)
      const next = settings.getSettings()
      if (key === 'sidebarCollapsed') {
        tabs.setLeftInset(next.sidebarCollapsed ? SIDEBAR_WIDTH_COLLAPSED : SIDEBAR_WIDTH_EXPANDED)
      }
      if (key === 'tabLayout') tabs.setTabLayout(next.tabLayout)
      if (key === 'sleepAfterMinutes' || key === 'batterySaverEnabled' || key === 'autoBatterySaver') {
        recomputeBatterySaver()
      }
      broadcastSettings(kairoWindow, next)
    }
  )

  // External links (explicit user action only)
  ipcMain.handle(IpcChannel.ShellOpenExternal, (_e, url: string) => {
    let parsed: URL
    try {
      parsed = new URL(url)
    } catch {
      return
    }
    if (ALLOWED_EXTERNAL_PROTOCOLS.has(parsed.protocol)) {
      void shell.openExternal(url)
    }
  })

  // Projects (Project Orbit) — all read-only against ~/Projects except the
  // explicit, user-initiated dev-server start/stop. See SECURITY.md.
  ipcMain.handle(IpcChannel.ProjectsGetAll, () => projectsService.getAllProjects())
  ipcMain.handle(IpcChannel.ProjectsRescan, async () => {
    const next = await projectsService.rescanProjects()
    broadcastProjectsChanged(kairoWindow)
    return next
  })
  ipcMain.handle(IpcChannel.ProjectsOpenFolder, (_e, path: string) => projectActions.openFolder(path))
  ipcMain.handle(IpcChannel.ProjectsOpenVSCode, (_e, path: string) => projectActions.openInVSCode(path))
  ipcMain.handle(IpcChannel.ProjectsOpenTerminal, (_e, path: string) =>
    projectActions.openTerminal(path)
  )
  ipcMain.handle(IpcChannel.ProjectsLaunchClaudeCode, (_e, path: string) =>
    projectActions.launchClaudeCode(path)
  )
  ipcMain.handle(IpcChannel.ProjectsCopyPath, (_e, path: string) => projectActions.copyPath(path))
  ipcMain.handle(IpcChannel.ProjectsCopyContext, (_e, project: ProjectInfo) =>
    projectActions.copyProjectContext(project)
  )
  ipcMain.handle(IpcChannel.ProjectsOpenGithub, (_e, remoteUrl: string | null) =>
    projectActions.openGithub(remoteUrl)
  )
  ipcMain.handle(IpcChannel.ProjectsOpenDeployment, (_e, url: string | null) =>
    projectActions.openDeployment(url)
  )
  ipcMain.handle(IpcChannel.ProjectsOpenLocalhost, (_e, port: number | null) =>
    projectActions.openLocalhost(port)
  )
  ipcMain.handle(IpcChannel.ProjectsGetReadme, (_e, path: string) => getFullReadme(path))
  ipcMain.handle(IpcChannel.ProjectsGetActivity, (_e, path: string) => getRecentCommits(path, 10))
  ipcMain.handle(
    IpcChannel.ProjectsStartDevServer,
    async (
      _e,
      path: string,
      packageManager: ProjectInfo['packageManager'],
      scripts: Record<string, string>,
      script?: string
    ) => {
      const started = startDevServer(path, packageManager, scripts, script)
      if (started) {
        await projectsService.refreshOne(path)
        broadcastProjectsChanged(kairoWindow)
      }
      return started
    }
  )
  ipcMain.handle(IpcChannel.ProjectsStopDevServer, async (_e, path: string) => {
    stopDevServer(path)
    await projectsService.refreshOne(path)
    broadcastProjectsChanged(kairoWindow)
  })
  ipcMain.handle(IpcChannel.ProjectsGetDevServerLog, (_e, path: string) => getDevServerLog(path))
  ipcMain.handle(
    IpcChannel.ProjectsSetOverride,
    async (_e, path: string, patch: Partial<ProjectOverride>) => {
      setOverride(path, patch)
      const updated = await projectsService.refreshOne(path)
      broadcastProjectsChanged(kairoWindow)
      return updated
    }
  )

  projectsService.setProjectsChangeListener(() => broadcastProjectsChanged(kairoWindow))
}
