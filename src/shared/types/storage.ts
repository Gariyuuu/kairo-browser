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

export const HOME_WIDGET_IDS = ['recent', 'favorites', 'downloads'] as const
export type HomeWidgetId = (typeof HOME_WIDGET_IDS)[number]

export const ACCENT_PRESETS = [
  '#7C9CFF', // periwinkle (default)
  '#8B7CFF', // violet
  '#5FD4C4', // teal
  '#FF7C9C', // rose
  '#FFB86B', // amber
  '#6BE0A6' // mint
] as const

export interface KairoSettings {
  theme: 'dark' | 'oled' | 'light' | 'system'
  accent: string
  defaultSearchEngine: 'google' | 'brave' | 'duckduckgo' | 'bing' | 'kagi'
  homeUrl: string
  tabLayout: 'horizontal' | 'vertical'
  restoreSessionOnLaunch: boolean
  sidebarCollapsed: boolean
  homeWidgets: HomeWidgetId[]
}

export const DEFAULT_SETTINGS: KairoSettings = {
  theme: 'dark',
  accent: ACCENT_PRESETS[0],
  defaultSearchEngine: 'google',
  homeUrl: 'kairo://home',
  tabLayout: 'horizontal',
  restoreSessionOnLaunch: true,
  sidebarCollapsed: false,
  homeWidgets: ['recent', 'favorites', 'downloads']
}
