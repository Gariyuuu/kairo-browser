import { ipcRenderer } from 'electron'
import { IpcChannel } from '@shared/constants/ipc'
import type { CreateTabOptions, TabState } from '@shared/types/tabs'
import type {
  BookmarkEntry,
  DownloadEntry,
  HistoryEntry,
  KairoSettings
} from '@shared/types/storage'
import type { CommitEntry, ProjectInfo, ProjectOverride } from '@shared/types/projects'
import type { SplitState, WorkspaceInfo } from '@shared/types/workspaces'
import type { ModeInfo, ModeUpdatePatch } from '@shared/types/modes'
import type { ThemeInfo, ThemeUpdatePatch } from '@shared/types/themes'
import type { ManagedPermission, PermissionState, ShieldsStats } from '@shared/types/privacy'
import type { PulseSnapshot } from '@shared/types/performance'
import type {
  AIConfig,
  AIConfigPatch,
  AIConversation,
  AIConversationSummary,
  AIMessage,
  AIPageContext
} from '@shared/types/ai'

/**
 * Full window.kairo surface. Only ever exposed to trusted origins: the chrome
 * shell (preload/index.ts) and kairo:// internal pages (preload/tab.ts, gated
 * on location.protocol). Never exposed to arbitrary http(s) tab content.
 */
export function buildKairoApi() {
  return {
    tabs: {
      create: (options?: CreateTabOptions): Promise<string> =>
        ipcRenderer.invoke(IpcChannel.TabsCreate, options ?? {}),
      close: (id: string): Promise<void> => ipcRenderer.invoke(IpcChannel.TabsClose, id),
      activate: (id: string): Promise<void> => ipcRenderer.invoke(IpcChannel.TabsActivate, id),
      navigate: (id: string, url: string): Promise<void> =>
        ipcRenderer.invoke(IpcChannel.TabsNavigate, id, url),
      goBack: (id: string): Promise<void> => ipcRenderer.invoke(IpcChannel.TabsGoBack, id),
      goForward: (id: string): Promise<void> => ipcRenderer.invoke(IpcChannel.TabsGoForward, id),
      reload: (id: string): Promise<void> => ipcRenderer.invoke(IpcChannel.TabsReload, id),
      stop: (id: string): Promise<void> => ipcRenderer.invoke(IpcChannel.TabsStop, id),
      getAll: (): Promise<TabState[]> => ipcRenderer.invoke(IpcChannel.TabsGetAll),
      getAllAcrossWorkspaces: (): Promise<TabState[]> =>
        ipcRenderer.invoke(IpcChannel.TabsGetAllAcrossWorkspaces),
      duplicate: (id: string): Promise<string | null> =>
        ipcRenderer.invoke(IpcChannel.TabsDuplicate, id),
      closeOthers: (id: string): Promise<void> =>
        ipcRenderer.invoke(IpcChannel.TabsCloseOthers, id),
      reorder: (orderedIds: string[]): Promise<void> =>
        ipcRenderer.invoke(IpcChannel.TabsReorder, orderedIds),
      setPinned: (id: string, pinned: boolean): Promise<void> =>
        ipcRenderer.invoke(IpcChannel.TabsSetPinned, id, pinned),
      sleep: (id: string): Promise<void> => ipcRenderer.invoke(IpcChannel.TabsSleep, id),
      openSplit: (secondaryTabId: string, ratio?: number): Promise<void> =>
        ipcRenderer.invoke(IpcChannel.TabsOpenSplit, secondaryTabId, ratio),
      closeSplit: (): Promise<void> => ipcRenderer.invoke(IpcChannel.TabsCloseSplit),
      getSplitState: (): Promise<SplitState | null> =>
        ipcRenderer.invoke(IpcChannel.TabsGetSplitState),
      setOverlayVisible: (visible: boolean): Promise<void> =>
        ipcRenderer.invoke(IpcChannel.TabsSetOverlayVisible, visible),
      onStateChanged: (callback: (tabs: TabState[]) => void): (() => void) => {
        const listener = (_e: Electron.IpcRendererEvent, tabs: TabState[]): void => callback(tabs)
        ipcRenderer.on(IpcChannel.TabsStateChanged, listener)
        return () => ipcRenderer.removeListener(IpcChannel.TabsStateChanged, listener)
      },
      onSplitStateChanged: (callback: (split: SplitState | null) => void): (() => void) => {
        const listener = (_e: Electron.IpcRendererEvent, split: SplitState | null): void =>
          callback(split)
        ipcRenderer.on(IpcChannel.TabsSplitStateChanged, listener)
        return () => ipcRenderer.removeListener(IpcChannel.TabsSplitStateChanged, listener)
      }
    },
    workspaces: {
      getAll: (): Promise<WorkspaceInfo[]> => ipcRenderer.invoke(IpcChannel.WorkspacesGetAll),
      getActive: (): Promise<string> => ipcRenderer.invoke(IpcChannel.WorkspacesGetActive),
      create: (name: string): Promise<WorkspaceInfo> =>
        ipcRenderer.invoke(IpcChannel.WorkspacesCreate, name),
      rename: (id: string, name: string): Promise<void> =>
        ipcRenderer.invoke(IpcChannel.WorkspacesRename, id, name),
      setColor: (id: string, color: string): Promise<void> =>
        ipcRenderer.invoke(IpcChannel.WorkspacesSetColor, id, color),
      delete: (id: string): Promise<void> => ipcRenderer.invoke(IpcChannel.WorkspacesDelete, id),
      switch: (id: string): Promise<void> => ipcRenderer.invoke(IpcChannel.WorkspacesSwitch, id),
      onChanged: (
        callback: (workspaces: WorkspaceInfo[], activeId: string) => void
      ): (() => void) => {
        const listener = (
          _e: Electron.IpcRendererEvent,
          workspaces: WorkspaceInfo[],
          activeId: string
        ): void => callback(workspaces, activeId)
        ipcRenderer.on(IpcChannel.WorkspacesChanged, listener)
        return () => ipcRenderer.removeListener(IpcChannel.WorkspacesChanged, listener)
      }
    },
    modes: {
      getAll: (): Promise<ModeInfo[]> => ipcRenderer.invoke(IpcChannel.ModesGetAll),
      create: (name: string): Promise<ModeInfo> => ipcRenderer.invoke(IpcChannel.ModesCreate, name),
      update: (id: string, patch: ModeUpdatePatch): Promise<ModeInfo | null> =>
        ipcRenderer.invoke(IpcChannel.ModesUpdate, id, patch),
      delete: (id: string): Promise<void> => ipcRenderer.invoke(IpcChannel.ModesDelete, id),
      activate: (id: string): Promise<ModeInfo | null> =>
        ipcRenderer.invoke(IpcChannel.ModesActivate, id),
      onChanged: (callback: () => void): (() => void) => {
        const listener = (): void => callback()
        ipcRenderer.on(IpcChannel.ModesChanged, listener)
        return () => ipcRenderer.removeListener(IpcChannel.ModesChanged, listener)
      }
    },
    themes: {
      getAll: (): Promise<ThemeInfo[]> => ipcRenderer.invoke(IpcChannel.ThemesGetAll),
      create: (name: string): Promise<ThemeInfo> =>
        ipcRenderer.invoke(IpcChannel.ThemesCreate, name),
      update: (id: string, patch: ThemeUpdatePatch): Promise<ThemeInfo | null> =>
        ipcRenderer.invoke(IpcChannel.ThemesUpdate, id, patch),
      delete: (id: string): Promise<void> => ipcRenderer.invoke(IpcChannel.ThemesDelete, id),
      activate: (id: string | null): Promise<ThemeInfo | null> =>
        ipcRenderer.invoke(IpcChannel.ThemesActivate, id),
      onChanged: (callback: () => void): (() => void) => {
        const listener = (): void => callback()
        ipcRenderer.on(IpcChannel.ThemesChanged, listener)
        return () => ipcRenderer.removeListener(IpcChannel.ThemesChanged, listener)
      }
    },
    shields: {
      getStats: (tabId: string): Promise<ShieldsStats> =>
        ipcRenderer.invoke(IpcChannel.ShieldsGetStats, tabId),
      setTrackersEnabled: (origin: string, enabled: boolean): Promise<void> =>
        ipcRenderer.invoke(IpcChannel.ShieldsSetTrackersEnabled, origin, enabled),
      getSitePermissions: (
        origin: string
      ): Promise<Partial<Record<ManagedPermission, PermissionState>>> =>
        ipcRenderer.invoke(IpcChannel.ShieldsGetSitePermissions, origin),
      setSitePermission: (
        origin: string,
        permission: ManagedPermission,
        state: PermissionState | null
      ): Promise<void> =>
        ipcRenderer.invoke(IpcChannel.ShieldsSetSitePermission, origin, permission, state),
      getCustomDomains: (): Promise<string[]> =>
        ipcRenderer.invoke(IpcChannel.ShieldsGetCustomDomains),
      addCustomDomain: (domain: string): Promise<void> =>
        ipcRenderer.invoke(IpcChannel.ShieldsAddCustomDomain, domain),
      removeCustomDomain: (domain: string): Promise<void> =>
        ipcRenderer.invoke(IpcChannel.ShieldsRemoveCustomDomain, domain)
    },
    pulse: {
      getSnapshot: (): Promise<PulseSnapshot> => ipcRenderer.invoke(IpcChannel.PulseGetSnapshot)
    },
    ai: {
      getConfig: (): Promise<AIConfig> => ipcRenderer.invoke(IpcChannel.AiGetConfig),
      setConfig: (patch: AIConfigPatch): Promise<AIConfig> =>
        ipcRenderer.invoke(IpcChannel.AiSetConfig, patch),
      extractPageContext: (tabId: string): Promise<AIPageContext | null> =>
        ipcRenderer.invoke(IpcChannel.AiExtractPageContext, tabId),
      sendMessage: (requestId: string, messages: AIMessage[]): Promise<void> =>
        ipcRenderer.invoke(IpcChannel.AiSendMessage, requestId, messages),
      onStreamChunk: (callback: (requestId: string, delta: string) => void): (() => void) => {
        const listener = (_e: Electron.IpcRendererEvent, requestId: string, delta: string): void =>
          callback(requestId, delta)
        ipcRenderer.on(IpcChannel.AiStreamChunk, listener)
        return () => ipcRenderer.removeListener(IpcChannel.AiStreamChunk, listener)
      },
      listConversations: (): Promise<AIConversationSummary[]> =>
        ipcRenderer.invoke(IpcChannel.AiListConversations),
      getConversation: (id: string): Promise<AIConversation | null> =>
        ipcRenderer.invoke(IpcChannel.AiGetConversation, id),
      saveConversation: (
        id: string | null,
        title: string,
        messages: AIMessage[]
      ): Promise<AIConversationSummary> =>
        ipcRenderer.invoke(IpcChannel.AiSaveConversation, id, title, messages),
      deleteConversation: (id: string): Promise<void> =>
        ipcRenderer.invoke(IpcChannel.AiDeleteConversation, id),
      onConversationsChanged: (callback: () => void): (() => void) => {
        const listener = (): void => callback()
        ipcRenderer.on(IpcChannel.AiConversationsChanged, listener)
        return () => ipcRenderer.removeListener(IpcChannel.AiConversationsChanged, listener)
      }
    },
    window: {
      minimize: (): Promise<void> => ipcRenderer.invoke(IpcChannel.WindowMinimize),
      maximize: (): Promise<void> => ipcRenderer.invoke(IpcChannel.WindowMaximize),
      close: (): Promise<void> => ipcRenderer.invoke(IpcChannel.WindowClose)
    },
    history: {
      getRecent: (limit?: number): Promise<HistoryEntry[]> =>
        ipcRenderer.invoke(IpcChannel.HistoryGetRecent, limit),
      search: (query: string): Promise<HistoryEntry[]> =>
        ipcRenderer.invoke(IpcChannel.HistorySearch, query),
      clear: (): Promise<void> => ipcRenderer.invoke(IpcChannel.HistoryClear),
      deleteEntry: (id: number): Promise<void> =>
        ipcRenderer.invoke(IpcChannel.HistoryDeleteEntry, id)
    },
    bookmarks: {
      getAll: (): Promise<BookmarkEntry[]> => ipcRenderer.invoke(IpcChannel.BookmarksGetAll),
      add: (url: string, title: string, favicon: string | null): Promise<BookmarkEntry> =>
        ipcRenderer.invoke(IpcChannel.BookmarksAdd, url, title, favicon),
      remove: (url: string): Promise<void> => ipcRenderer.invoke(IpcChannel.BookmarksRemove, url),
      isBookmarked: (url: string): Promise<boolean> =>
        ipcRenderer.invoke(IpcChannel.BookmarksIsBookmarked, url)
    },
    downloads: {
      getAll: (): Promise<DownloadEntry[]> => ipcRenderer.invoke(IpcChannel.DownloadsGetAll),
      open: (path: string): Promise<void> => ipcRenderer.invoke(IpcChannel.DownloadsOpen, path),
      showInFolder: (path: string): Promise<void> =>
        ipcRenderer.invoke(IpcChannel.DownloadsShowInFolder, path),
      onStateChanged: (callback: (downloads: DownloadEntry[]) => void): (() => void) => {
        const listener = (_e: Electron.IpcRendererEvent, downloads: DownloadEntry[]): void =>
          callback(downloads)
        ipcRenderer.on(IpcChannel.DownloadsStateChanged, listener)
        return () => ipcRenderer.removeListener(IpcChannel.DownloadsStateChanged, listener)
      }
    },
    settings: {
      get: (): Promise<KairoSettings> => ipcRenderer.invoke(IpcChannel.SettingsGet),
      set: <K extends keyof KairoSettings>(key: K, value: KairoSettings[K]): Promise<void> =>
        ipcRenderer.invoke(IpcChannel.SettingsSet, key, value),
      onChanged: (callback: (settings: KairoSettings) => void): (() => void) => {
        const listener = (_e: Electron.IpcRendererEvent, settings: KairoSettings): void =>
          callback(settings)
        ipcRenderer.on(IpcChannel.SettingsChanged, listener)
        return () => ipcRenderer.removeListener(IpcChannel.SettingsChanged, listener)
      }
    },
    shell: {
      openExternal: (url: string): Promise<void> =>
        ipcRenderer.invoke(IpcChannel.ShellOpenExternal, url)
    },
    shortcuts: {
      onFocusUrlBar: (callback: () => void): (() => void) => {
        const listener = (): void => callback()
        ipcRenderer.on(IpcChannel.ShortcutFocusUrlBar, listener)
        return () => ipcRenderer.removeListener(IpcChannel.ShortcutFocusUrlBar, listener)
      },
      onToggleTabUniverse: (callback: () => void): (() => void) => {
        const listener = (): void => callback()
        ipcRenderer.on(IpcChannel.ShortcutToggleTabUniverse, listener)
        return () => ipcRenderer.removeListener(IpcChannel.ShortcutToggleTabUniverse, listener)
      },
      onToggleAiSidebar: (callback: () => void): (() => void) => {
        const listener = (): void => callback()
        ipcRenderer.on(IpcChannel.ShortcutToggleAiSidebar, listener)
        return () => ipcRenderer.removeListener(IpcChannel.ShortcutToggleAiSidebar, listener)
      }
    },
    projects: {
      getAll: (): Promise<ProjectInfo[]> => ipcRenderer.invoke(IpcChannel.ProjectsGetAll),
      rescan: (): Promise<ProjectInfo[]> => ipcRenderer.invoke(IpcChannel.ProjectsRescan),
      openFolder: (path: string): Promise<void> =>
        ipcRenderer.invoke(IpcChannel.ProjectsOpenFolder, path),
      openInVSCode: (path: string): Promise<void> =>
        ipcRenderer.invoke(IpcChannel.ProjectsOpenVSCode, path),
      openTerminal: (path: string): Promise<void> =>
        ipcRenderer.invoke(IpcChannel.ProjectsOpenTerminal, path),
      launchClaudeCode: (path: string): Promise<void> =>
        ipcRenderer.invoke(IpcChannel.ProjectsLaunchClaudeCode, path),
      copyPath: (path: string): Promise<void> =>
        ipcRenderer.invoke(IpcChannel.ProjectsCopyPath, path),
      copyContext: (project: ProjectInfo): Promise<void> =>
        ipcRenderer.invoke(IpcChannel.ProjectsCopyContext, project),
      openGithub: (remoteUrl: string | null): Promise<void> =>
        ipcRenderer.invoke(IpcChannel.ProjectsOpenGithub, remoteUrl),
      openDeployment: (url: string | null): Promise<void> =>
        ipcRenderer.invoke(IpcChannel.ProjectsOpenDeployment, url),
      openLocalhost: (port: number | null): Promise<void> =>
        ipcRenderer.invoke(IpcChannel.ProjectsOpenLocalhost, port),
      getReadme: (path: string): Promise<string | null> =>
        ipcRenderer.invoke(IpcChannel.ProjectsGetReadme, path),
      getActivity: (path: string): Promise<CommitEntry[]> =>
        ipcRenderer.invoke(IpcChannel.ProjectsGetActivity, path),
      startDevServer: (
        path: string,
        packageManager: ProjectInfo['packageManager'],
        scripts: Record<string, string>,
        script?: string
      ): Promise<boolean> =>
        ipcRenderer.invoke(IpcChannel.ProjectsStartDevServer, path, packageManager, scripts, script),
      stopDevServer: (path: string): Promise<void> =>
        ipcRenderer.invoke(IpcChannel.ProjectsStopDevServer, path),
      getDevServerLog: (path: string): Promise<string[]> =>
        ipcRenderer.invoke(IpcChannel.ProjectsGetDevServerLog, path),
      setOverride: (path: string, patch: Partial<ProjectOverride>): Promise<ProjectInfo | null> =>
        ipcRenderer.invoke(IpcChannel.ProjectsSetOverride, path, patch),
      onChanged: (callback: () => void): (() => void) => {
        const listener = (): void => callback()
        ipcRenderer.on(IpcChannel.ProjectsChanged, listener)
        return () => ipcRenderer.removeListener(IpcChannel.ProjectsChanged, listener)
      }
    }
  }
}

export type KairoApi = ReturnType<typeof buildKairoApi>
