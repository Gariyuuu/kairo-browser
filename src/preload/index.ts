import { contextBridge, ipcRenderer, type IpcRendererEvent } from 'electron'
import type { KairoApi } from './api'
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
 * Chrome-shell preload. Only ever attached to the top-level browser window,
 * which renders Kairo's own UI and never navigates to remote content — so
 * the full API is safe to expose unconditionally here.
 *
 * This file is deliberately self-contained at runtime (no local runtime
 * imports, only 'electron') and its implementation is duplicated in tab.ts
 * rather than shared through a third module. Electron's sandboxed preload
 * loader (sandbox: true) has a restricted require() that can only resolve
 * 'electron' and Node builtins — a shared chunk between two preload entry
 * points in one Rollup build (which importing a common runtime module here
 * would produce) fails at runtime with "module not found". IPC channel
 * names are inlined as literals for the same reason; see
 * shared/constants/ipc.ts for the canonical list main/renderer code uses.
 * `KairoApi` (type-only, erased at build time — no runtime cost) keeps this
 * duplicate structurally verified against ./api.ts, the single typed source
 * of truth.
 */
function buildKairoApi(): KairoApi {
  return {
    tabs: {
      create: (options?: CreateTabOptions): Promise<string> =>
        ipcRenderer.invoke('tabs:create', options ?? {}),
      close: (id: string): Promise<void> => ipcRenderer.invoke('tabs:close', id),
      activate: (id: string): Promise<void> => ipcRenderer.invoke('tabs:activate', id),
      navigate: (id: string, url: string): Promise<void> =>
        ipcRenderer.invoke('tabs:navigate', id, url),
      goBack: (id: string): Promise<void> => ipcRenderer.invoke('tabs:go-back', id),
      goForward: (id: string): Promise<void> => ipcRenderer.invoke('tabs:go-forward', id),
      reload: (id: string): Promise<void> => ipcRenderer.invoke('tabs:reload', id),
      stop: (id: string): Promise<void> => ipcRenderer.invoke('tabs:stop', id),
      getAll: (): Promise<TabState[]> => ipcRenderer.invoke('tabs:get-all'),
      getAllAcrossWorkspaces: (): Promise<TabState[]> =>
        ipcRenderer.invoke('tabs:get-all-across-workspaces'),
      duplicate: (id: string): Promise<string | null> => ipcRenderer.invoke('tabs:duplicate', id),
      closeOthers: (id: string): Promise<void> => ipcRenderer.invoke('tabs:close-others', id),
      reorder: (orderedIds: string[]): Promise<void> =>
        ipcRenderer.invoke('tabs:reorder', orderedIds),
      setPinned: (id: string, pinned: boolean): Promise<void> =>
        ipcRenderer.invoke('tabs:set-pinned', id, pinned),
      sleep: (id: string): Promise<void> => ipcRenderer.invoke('tabs:sleep', id),
      openSplit: (secondaryTabId: string, ratio?: number): Promise<void> =>
        ipcRenderer.invoke('tabs:open-split', secondaryTabId, ratio),
      closeSplit: (): Promise<void> => ipcRenderer.invoke('tabs:close-split'),
      getSplitState: (): Promise<SplitState | null> => ipcRenderer.invoke('tabs:get-split-state'),
      setOverlayVisible: (visible: boolean): Promise<void> =>
        ipcRenderer.invoke('tabs:set-overlay-visible', visible),
      onStateChanged: (callback: (tabs: TabState[]) => void): (() => void) => {
        const listener = (_e: IpcRendererEvent, tabs: TabState[]): void => callback(tabs)
        ipcRenderer.on('tabs:state-changed', listener)
        return () => ipcRenderer.removeListener('tabs:state-changed', listener)
      },
      onSplitStateChanged: (callback: (split: SplitState | null) => void): (() => void) => {
        const listener = (_e: IpcRendererEvent, split: SplitState | null): void => callback(split)
        ipcRenderer.on('tabs:split-state-changed', listener)
        return () => ipcRenderer.removeListener('tabs:split-state-changed', listener)
      }
    },
    workspaces: {
      getAll: (): Promise<WorkspaceInfo[]> => ipcRenderer.invoke('workspaces:get-all'),
      getActive: (): Promise<string> => ipcRenderer.invoke('workspaces:get-active'),
      create: (name: string): Promise<WorkspaceInfo> => ipcRenderer.invoke('workspaces:create', name),
      rename: (id: string, name: string): Promise<void> =>
        ipcRenderer.invoke('workspaces:rename', id, name),
      setColor: (id: string, color: string): Promise<void> =>
        ipcRenderer.invoke('workspaces:set-color', id, color),
      delete: (id: string): Promise<void> => ipcRenderer.invoke('workspaces:delete', id),
      switch: (id: string): Promise<void> => ipcRenderer.invoke('workspaces:switch', id),
      onChanged: (
        callback: (workspaces: WorkspaceInfo[], activeId: string) => void
      ): (() => void) => {
        const listener = (
          _e: IpcRendererEvent,
          workspaces: WorkspaceInfo[],
          activeId: string
        ): void => callback(workspaces, activeId)
        ipcRenderer.on('workspaces:changed', listener)
        return () => ipcRenderer.removeListener('workspaces:changed', listener)
      }
    },
    modes: {
      getAll: (): Promise<ModeInfo[]> => ipcRenderer.invoke('modes:get-all'),
      create: (name: string): Promise<ModeInfo> => ipcRenderer.invoke('modes:create', name),
      update: (id: string, patch: ModeUpdatePatch): Promise<ModeInfo | null> =>
        ipcRenderer.invoke('modes:update', id, patch),
      delete: (id: string): Promise<void> => ipcRenderer.invoke('modes:delete', id),
      activate: (id: string): Promise<ModeInfo | null> => ipcRenderer.invoke('modes:activate', id),
      onChanged: (callback: () => void): (() => void) => {
        const listener = (): void => callback()
        ipcRenderer.on('modes:changed', listener)
        return () => ipcRenderer.removeListener('modes:changed', listener)
      }
    },
    themes: {
      getAll: (): Promise<ThemeInfo[]> => ipcRenderer.invoke('themes:get-all'),
      create: (name: string): Promise<ThemeInfo> => ipcRenderer.invoke('themes:create', name),
      update: (id: string, patch: ThemeUpdatePatch): Promise<ThemeInfo | null> =>
        ipcRenderer.invoke('themes:update', id, patch),
      delete: (id: string): Promise<void> => ipcRenderer.invoke('themes:delete', id),
      activate: (id: string | null): Promise<ThemeInfo | null> =>
        ipcRenderer.invoke('themes:activate', id),
      onChanged: (callback: () => void): (() => void) => {
        const listener = (): void => callback()
        ipcRenderer.on('themes:changed', listener)
        return () => ipcRenderer.removeListener('themes:changed', listener)
      }
    },
    shields: {
      getStats: (tabId: string): Promise<ShieldsStats> =>
        ipcRenderer.invoke('shields:get-stats', tabId),
      setTrackersEnabled: (origin: string, enabled: boolean): Promise<void> =>
        ipcRenderer.invoke('shields:set-trackers-enabled', origin, enabled),
      getSitePermissions: (
        origin: string
      ): Promise<Partial<Record<ManagedPermission, PermissionState>>> =>
        ipcRenderer.invoke('shields:get-site-permissions', origin),
      setSitePermission: (
        origin: string,
        permission: ManagedPermission,
        state: PermissionState | null
      ): Promise<void> =>
        ipcRenderer.invoke('shields:set-site-permission', origin, permission, state),
      getCustomDomains: (): Promise<string[]> => ipcRenderer.invoke('shields:get-custom-domains'),
      addCustomDomain: (domain: string): Promise<void> =>
        ipcRenderer.invoke('shields:add-custom-domain', domain),
      removeCustomDomain: (domain: string): Promise<void> =>
        ipcRenderer.invoke('shields:remove-custom-domain', domain)
    },
    pulse: {
      getSnapshot: (): Promise<PulseSnapshot> => ipcRenderer.invoke('pulse:get-snapshot')
    },
    ai: {
      getConfig: (): Promise<AIConfig> => ipcRenderer.invoke('ai:get-config'),
      setConfig: (patch: AIConfigPatch): Promise<AIConfig> =>
        ipcRenderer.invoke('ai:set-config', patch),
      extractPageContext: (tabId: string): Promise<AIPageContext | null> =>
        ipcRenderer.invoke('ai:extract-page-context', tabId),
      sendMessage: (requestId: string, messages: AIMessage[]): Promise<void> =>
        ipcRenderer.invoke('ai:send-message', requestId, messages),
      onStreamChunk: (callback: (requestId: string, delta: string) => void): (() => void) => {
        const listener = (_e: IpcRendererEvent, requestId: string, delta: string): void =>
          callback(requestId, delta)
        ipcRenderer.on('ai:stream-chunk', listener)
        return () => ipcRenderer.removeListener('ai:stream-chunk', listener)
      },
      listConversations: (): Promise<AIConversationSummary[]> =>
        ipcRenderer.invoke('ai:list-conversations'),
      getConversation: (id: string): Promise<AIConversation | null> =>
        ipcRenderer.invoke('ai:get-conversation', id),
      saveConversation: (
        id: string | null,
        title: string,
        messages: AIMessage[]
      ): Promise<AIConversationSummary> =>
        ipcRenderer.invoke('ai:save-conversation', id, title, messages),
      deleteConversation: (id: string): Promise<void> =>
        ipcRenderer.invoke('ai:delete-conversation', id),
      onConversationsChanged: (callback: () => void): (() => void) => {
        const listener = (): void => callback()
        ipcRenderer.on('ai:conversations-changed', listener)
        return () => ipcRenderer.removeListener('ai:conversations-changed', listener)
      }
    },
    window: {
      minimize: (): Promise<void> => ipcRenderer.invoke('window:minimize'),
      maximize: (): Promise<void> => ipcRenderer.invoke('window:maximize'),
      close: (): Promise<void> => ipcRenderer.invoke('window:close')
    },
    history: {
      getRecent: (limit?: number): Promise<HistoryEntry[]> =>
        ipcRenderer.invoke('history:get-recent', limit),
      search: (query: string): Promise<HistoryEntry[]> =>
        ipcRenderer.invoke('history:search', query),
      clear: (): Promise<void> => ipcRenderer.invoke('history:clear'),
      deleteEntry: (id: number): Promise<void> => ipcRenderer.invoke('history:delete-entry', id)
    },
    bookmarks: {
      getAll: (): Promise<BookmarkEntry[]> => ipcRenderer.invoke('bookmarks:get-all'),
      add: (url: string, title: string, favicon: string | null): Promise<BookmarkEntry> =>
        ipcRenderer.invoke('bookmarks:add', url, title, favicon),
      remove: (url: string): Promise<void> => ipcRenderer.invoke('bookmarks:remove', url),
      isBookmarked: (url: string): Promise<boolean> =>
        ipcRenderer.invoke('bookmarks:is-bookmarked', url)
    },
    downloads: {
      getAll: (): Promise<DownloadEntry[]> => ipcRenderer.invoke('downloads:get-all'),
      open: (path: string): Promise<void> => ipcRenderer.invoke('downloads:open', path),
      showInFolder: (path: string): Promise<void> =>
        ipcRenderer.invoke('downloads:show-in-folder', path),
      onStateChanged: (callback: (downloads: DownloadEntry[]) => void): (() => void) => {
        const listener = (_e: IpcRendererEvent, downloads: DownloadEntry[]): void =>
          callback(downloads)
        ipcRenderer.on('downloads:state-changed', listener)
        return () => ipcRenderer.removeListener('downloads:state-changed', listener)
      }
    },
    settings: {
      get: (): Promise<KairoSettings> => ipcRenderer.invoke('settings:get'),
      set: <K extends keyof KairoSettings>(key: K, value: KairoSettings[K]): Promise<void> =>
        ipcRenderer.invoke('settings:set', key, value),
      onChanged: (callback: (settings: KairoSettings) => void): (() => void) => {
        const listener = (_e: IpcRendererEvent, settings: KairoSettings): void =>
          callback(settings)
        ipcRenderer.on('settings:changed', listener)
        return () => ipcRenderer.removeListener('settings:changed', listener)
      }
    },
    shell: {
      openExternal: (url: string): Promise<void> => ipcRenderer.invoke('shell:open-external', url)
    },
    shortcuts: {
      onFocusUrlBar: (callback: () => void): (() => void) => {
        const listener = (): void => callback()
        ipcRenderer.on('shortcut:focus-url-bar', listener)
        return () => ipcRenderer.removeListener('shortcut:focus-url-bar', listener)
      },
      onToggleTabUniverse: (callback: () => void): (() => void) => {
        const listener = (): void => callback()
        ipcRenderer.on('shortcut:toggle-tab-universe', listener)
        return () => ipcRenderer.removeListener('shortcut:toggle-tab-universe', listener)
      },
      onToggleAiSidebar: (callback: () => void): (() => void) => {
        const listener = (): void => callback()
        ipcRenderer.on('shortcut:toggle-ai-sidebar', listener)
        return () => ipcRenderer.removeListener('shortcut:toggle-ai-sidebar', listener)
      }
    },
    projects: {
      getAll: (): Promise<ProjectInfo[]> => ipcRenderer.invoke('projects:get-all'),
      rescan: (): Promise<ProjectInfo[]> => ipcRenderer.invoke('projects:rescan'),
      openFolder: (path: string): Promise<void> => ipcRenderer.invoke('projects:open-folder', path),
      openInVSCode: (path: string): Promise<void> =>
        ipcRenderer.invoke('projects:open-vscode', path),
      openTerminal: (path: string): Promise<void> =>
        ipcRenderer.invoke('projects:open-terminal', path),
      launchClaudeCode: (path: string): Promise<void> =>
        ipcRenderer.invoke('projects:launch-claude-code', path),
      copyPath: (path: string): Promise<void> => ipcRenderer.invoke('projects:copy-path', path),
      copyContext: (project: ProjectInfo): Promise<void> =>
        ipcRenderer.invoke('projects:copy-context', project),
      openGithub: (remoteUrl: string | null): Promise<void> =>
        ipcRenderer.invoke('projects:open-github', remoteUrl),
      openDeployment: (url: string | null): Promise<void> =>
        ipcRenderer.invoke('projects:open-deployment', url),
      openLocalhost: (port: number | null): Promise<void> =>
        ipcRenderer.invoke('projects:open-localhost', port),
      getReadme: (path: string): Promise<string | null> =>
        ipcRenderer.invoke('projects:get-readme', path),
      getActivity: (path: string): Promise<CommitEntry[]> =>
        ipcRenderer.invoke('projects:get-activity', path),
      startDevServer: (
        path: string,
        packageManager: ProjectInfo['packageManager'],
        scripts: Record<string, string>,
        script?: string
      ): Promise<boolean> =>
        ipcRenderer.invoke('projects:start-dev-server', path, packageManager, scripts, script),
      stopDevServer: (path: string): Promise<void> =>
        ipcRenderer.invoke('projects:stop-dev-server', path),
      getDevServerLog: (path: string): Promise<string[]> =>
        ipcRenderer.invoke('projects:get-dev-server-log', path),
      setOverride: (path: string, patch: Partial<ProjectOverride>): Promise<ProjectInfo | null> =>
        ipcRenderer.invoke('projects:set-override', path, patch),
      onChanged: (callback: () => void): (() => void) => {
        const listener = (): void => callback()
        ipcRenderer.on('projects:changed', listener)
        return () => ipcRenderer.removeListener('projects:changed', listener)
      }
    }
  }
}

contextBridge.exposeInMainWorld('kairo', buildKairoApi())
