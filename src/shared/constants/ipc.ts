/**
 * Every IPC channel Kairo uses. Renderer never talks to ipcRenderer directly —
 * only through the typed window.kairo bridge in preload, built from this list.
 */
export const IpcChannel = {
  // Tabs (invoke/handle)
  TabsCreate: 'tabs:create',
  TabsClose: 'tabs:close',
  TabsActivate: 'tabs:activate',
  TabsNavigate: 'tabs:navigate',
  TabsGoBack: 'tabs:go-back',
  TabsGoForward: 'tabs:go-forward',
  TabsReload: 'tabs:reload',
  TabsStop: 'tabs:stop',
  TabsGetAll: 'tabs:get-all',
  TabsDuplicate: 'tabs:duplicate',
  TabsCloseOthers: 'tabs:close-others',
  TabsReorder: 'tabs:reorder',

  // Tab state pushed main -> renderer
  TabsStateChanged: 'tabs:state-changed',

  // Window chrome
  WindowMinimize: 'window:minimize',
  WindowMaximize: 'window:maximize',
  WindowClose: 'window:close',

  // History / bookmarks
  HistoryGetRecent: 'history:get-recent',
  HistorySearch: 'history:search',
  HistoryClear: 'history:clear',
  HistoryDeleteEntry: 'history:delete-entry',
  BookmarksGetAll: 'bookmarks:get-all',
  BookmarksAdd: 'bookmarks:add',
  BookmarksRemove: 'bookmarks:remove',
  BookmarksIsBookmarked: 'bookmarks:is-bookmarked',

  // Downloads
  DownloadsGetAll: 'downloads:get-all',
  DownloadsOpen: 'downloads:open',
  DownloadsShowInFolder: 'downloads:show-in-folder',
  DownloadsCancel: 'downloads:cancel',
  DownloadsRetry: 'downloads:retry',
  DownloadsStateChanged: 'downloads:state-changed',

  // Settings
  SettingsGet: 'settings:get',
  SettingsSet: 'settings:set',
  SettingsChanged: 'settings:changed',

  // External
  ShellOpenExternal: 'shell:open-external',

  // Shortcuts pushed main -> renderer (accelerators live in the app menu,
  // main process, so they work regardless of which view has focus)
  ShortcutFocusUrlBar: 'shortcut:focus-url-bar'
} as const

export type IpcChannelName = (typeof IpcChannel)[keyof typeof IpcChannel]
