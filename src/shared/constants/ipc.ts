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
  TabsGetAllAcrossWorkspaces: 'tabs:get-all-across-workspaces',
  TabsDuplicate: 'tabs:duplicate',
  TabsCloseOthers: 'tabs:close-others',
  TabsReorder: 'tabs:reorder',
  TabsSetPinned: 'tabs:set-pinned',
  TabsSleep: 'tabs:sleep',
  TabsOpenSplit: 'tabs:open-split',
  TabsCloseSplit: 'tabs:close-split',
  TabsGetSplitState: 'tabs:get-split-state',
  TabsSetOverlayVisible: 'tabs:set-overlay-visible',

  // Tab state pushed main -> renderer
  TabsStateChanged: 'tabs:state-changed',
  TabsSplitStateChanged: 'tabs:split-state-changed',

  // Workspaces
  WorkspacesGetAll: 'workspaces:get-all',
  WorkspacesCreate: 'workspaces:create',
  WorkspacesRename: 'workspaces:rename',
  WorkspacesSetColor: 'workspaces:set-color',
  WorkspacesDelete: 'workspaces:delete',
  WorkspacesSwitch: 'workspaces:switch',
  WorkspacesGetActive: 'workspaces:get-active',
  WorkspacesChanged: 'workspaces:changed',

  // Modes
  ModesGetAll: 'modes:get-all',
  ModesCreate: 'modes:create',
  ModesUpdate: 'modes:update',
  ModesDelete: 'modes:delete',
  ModesActivate: 'modes:activate',
  ModesChanged: 'modes:changed',

  // Themes
  ThemesGetAll: 'themes:get-all',
  ThemesCreate: 'themes:create',
  ThemesUpdate: 'themes:update',
  ThemesDelete: 'themes:delete',
  ThemesActivate: 'themes:activate',
  ThemesChanged: 'themes:changed',

  // Shields (Phase 8 — privacy)
  ShieldsGetStats: 'shields:get-stats',
  ShieldsSetTrackersEnabled: 'shields:set-trackers-enabled',
  ShieldsGetSitePermissions: 'shields:get-site-permissions',
  ShieldsSetSitePermission: 'shields:set-site-permission',
  ShieldsGetCustomDomains: 'shields:get-custom-domains',
  ShieldsAddCustomDomain: 'shields:add-custom-domain',
  ShieldsRemoveCustomDomain: 'shields:remove-custom-domain',

  // Pulse (Phase 9 — performance)
  PulseGetSnapshot: 'pulse:get-snapshot',

  // Ask (Phase 10 — AI)
  AiGetConfig: 'ai:get-config',
  AiSetConfig: 'ai:set-config',
  AiExtractPageContext: 'ai:extract-page-context',
  AiSendMessage: 'ai:send-message',
  AiStreamChunk: 'ai:stream-chunk',
  AiListConversations: 'ai:list-conversations',
  AiGetConversation: 'ai:get-conversation',
  AiSaveConversation: 'ai:save-conversation',
  AiDeleteConversation: 'ai:delete-conversation',
  AiConversationsChanged: 'ai:conversations-changed',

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

  // Projects (Project Orbit)
  ProjectsGetAll: 'projects:get-all',
  ProjectsRescan: 'projects:rescan',
  ProjectsChanged: 'projects:changed',
  ProjectsOpenFolder: 'projects:open-folder',
  ProjectsOpenVSCode: 'projects:open-vscode',
  ProjectsOpenTerminal: 'projects:open-terminal',
  ProjectsLaunchClaudeCode: 'projects:launch-claude-code',
  ProjectsCopyPath: 'projects:copy-path',
  ProjectsCopyContext: 'projects:copy-context',
  ProjectsOpenGithub: 'projects:open-github',
  ProjectsOpenDeployment: 'projects:open-deployment',
  ProjectsOpenLocalhost: 'projects:open-localhost',
  ProjectsGetReadme: 'projects:get-readme',
  ProjectsGetActivity: 'projects:get-activity',
  ProjectsStartDevServer: 'projects:start-dev-server',
  ProjectsStopDevServer: 'projects:stop-dev-server',
  ProjectsGetDevServerLog: 'projects:get-dev-server-log',
  ProjectsSetOverride: 'projects:set-override',

  // Shortcuts pushed main -> renderer (accelerators live in the app menu,
  // main process, so they work regardless of which view has focus)
  ShortcutFocusUrlBar: 'shortcut:focus-url-bar',
  ShortcutToggleTabUniverse: 'shortcut:toggle-tab-universe',
  ShortcutToggleAiSidebar: 'shortcut:toggle-ai-sidebar'
} as const

export type IpcChannelName = (typeof IpcChannel)[keyof typeof IpcChannel]
