export interface TabState {
  id: string
  url: string
  title: string
  favicon: string | null
  isLoading: boolean
  canGoBack: boolean
  canGoForward: boolean
  isActive: boolean
  isAudioPlaying: boolean
  isMuted: boolean
  createdAt: number
}

export interface CreateTabOptions {
  url?: string
  activate?: boolean
}
