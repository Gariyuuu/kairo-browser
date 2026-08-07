export interface HistoryEntry {
  id: number
  url: string
  title: string
  favicon: string | null
  visitedAt: number
}

export interface BookmarkEntry {
  id: number
  url: string
  title: string
  favicon: string | null
  folder: string | null
  createdAt: number
}

export type DownloadStatus = 'progressing' | 'completed' | 'cancelled' | 'interrupted'

export interface DownloadEntry {
  id: string
  filename: string
  path: string
  url: string
  sourceUrl: string
  status: DownloadStatus
  receivedBytes: number
  totalBytes: number
  startedAt: number
  completedAt: number | null
}

export interface SessionTab {
  url: string
  title: string
  isActive: boolean
  pinned: boolean
}

export interface KairoSettings {
  theme: 'dark' | 'oled' | 'light' | 'system'
  accent: string
  defaultSearchEngine: 'google' | 'brave' | 'duckduckgo' | 'bing' | 'kagi'
  homeUrl: string
  tabLayout: 'horizontal' | 'vertical'
  restoreSessionOnLaunch: boolean
}

export const DEFAULT_SETTINGS: KairoSettings = {
  theme: 'dark',
  accent: '#7C9CFF',
  defaultSearchEngine: 'google',
  homeUrl: 'kairo://home',
  tabLayout: 'horizontal',
  restoreSessionOnLaunch: true
}
