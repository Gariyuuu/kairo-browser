export interface TabState {
  id: string
  workspaceId: string
  url: string
  title: string
  favicon: string | null
  isLoading: boolean
  canGoBack: boolean
  canGoForward: boolean
  isActive: boolean
  isAudioPlaying: boolean
  isMuted: boolean
  isPinned: boolean
  isSleeping: boolean
  createdAt: number
  /** Real count of tracker/ad requests blocked since the last top-level
   * navigation started on this tab — reset in TabManager's
   * `did-start-loading` handler, incremented by the Shields webRequest
   * filter. Not a placeholder; see main/security/shields.ts. */
  blockedCount: number
}

export interface CreateTabOptions {
  url?: string
  activate?: boolean
  workspaceId?: string
  pinned?: boolean
}
