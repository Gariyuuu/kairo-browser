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

/** null = never auto-sleep inactive tabs. */
export const SLEEP_TIMEOUT_OPTIONS = [null, 15, 30, 60, 240] as const

export interface KairoSettings {
  theme: 'dark' | 'oled' | 'light' | 'system'
  accent: string
  /** Selected theme preset (built-in or custom) from the `themes` table.
   * null = plain base theme, no preset overlay (surface opacity, border
   * brightness, radius, animation intensity, font scale, background all
   * revert to defaults). */
  themeId: string | null
  timeBasedThemeEnabled: boolean
  defaultSearchEngine: 'google' | 'brave' | 'duckduckgo' | 'bing' | 'kagi'
  homeUrl: string
  tabLayout: 'horizontal' | 'vertical'
  restoreSessionOnLaunch: boolean
  sidebarCollapsed: boolean
  homeWidgets: HomeWidgetId[]
  sleepAfterMinutes: number | null
  /** Manual Battery Saver toggle. When `autoBatterySaver` is true, this
   * field is kept in sync with real `powerMonitor.isOnBatteryPower()`
   * state by the main process rather than driven by direct user clicks —
   * see main/ipc/handlers.ts's `recomputeBatterySaver`. */
  batterySaverEnabled: boolean
  autoBatterySaver: boolean
  /** Set once the first-launch spotlight tour (OnboardingTour.tsx) finishes
   * or is skipped. Replayable anytime from the Appearance popover regardless
   * of this flag — it only gates the automatic first-launch trigger. */
  hasSeenOnboarding: boolean
  /** Short synthesized UI tones (tab open/close, mode switch, AI reply) —
   * see renderer/src/app/sounds.ts. Real-time synthesized via Web Audio,
   * not bundled audio files. */
  soundsEnabled: boolean
}

export const DEFAULT_SETTINGS: KairoSettings = {
  theme: 'dark',
  accent: ACCENT_PRESETS[0],
  themeId: null,
  timeBasedThemeEnabled: false,
  defaultSearchEngine: 'google',
  homeUrl: 'kairo://home',
  tabLayout: 'horizontal',
  restoreSessionOnLaunch: true,
  sidebarCollapsed: false,
  homeWidgets: ['recent', 'favorites', 'downloads'],
  sleepAfterMinutes: 30,
  batterySaverEnabled: false,
  autoBatterySaver: false,
  hasSeenOnboarding: false,
  soundsEnabled: true
}
