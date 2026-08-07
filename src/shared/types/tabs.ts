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
}

export interface CreateTabOptions {
  url?: string
  activate?: boolean
  workspaceId?: string
  pinned?: boolean
}
