/** Thresholds for flagging a tab "heavy" — both read from real OS process
 * metrics (Electron's `app.getAppMetrics()`), never estimated. */
export const HEAVY_MEMORY_THRESHOLD_MB = 150
export const HEAVY_CPU_THRESHOLD_PERCENT = 20

/** Forced sleep timeout while Battery Saver is active, overriding (but
 * never overwriting) the user's normal `sleepAfterMinutes` preference. */
export const BATTERY_SAVER_SLEEP_MINUTES = 5

export interface TabMemoryInfo {
  tabId: string
  pid: number | null
  /** null when the tab is asleep (Phase 5) — its WebContentsView, and thus
   * its OS process, doesn't exist, so there is no real number to show. */
  memoryMB: number | null
  cpuPercent: number | null
  isHeavy: boolean
}

export interface PulseSnapshot {
  totalMemoryMB: number
  tabs: TabMemoryInfo[]
  onBatteryPower: boolean
  batterySaverEnabled: boolean
  autoBatterySaver: boolean
  effectiveSleepAfterMinutes: number | null
}
