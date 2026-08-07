import { ipcRenderer } from 'electron'
import { IpcChannel } from '@shared/constants/ipc'
import type { CreateTabOptions, TabState } from '@shared/types/tabs'
import type {
  BookmarkEntry,
  DownloadEntry,
  HistoryEntry,
  KairoSettings
} from '@shared/types/storage'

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
      duplicate: (id: string): Promise<string | null> =>
        ipcRenderer.invoke(IpcChannel.TabsDuplicate, id),
      closeOthers: (id: string): Promise<void> =>
        ipcRenderer.invoke(IpcChannel.TabsCloseOthers, id),
      reorder: (orderedIds: string[]): Promise<void> =>
        ipcRenderer.invoke(IpcChannel.TabsReorder, orderedIds),
      onStateChanged: (callback: (tabs: TabState[]) => void): (() => void) => {
        const listener = (_e: Electron.IpcRendererEvent, tabs: TabState[]): void => callback(tabs)
        ipcRenderer.on(IpcChannel.TabsStateChanged, listener)
        return () => ipcRenderer.removeListener(IpcChannel.TabsStateChanged, listener)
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
      }
    }
  }
}

export type KairoApi = ReturnType<typeof buildKairoApi>
