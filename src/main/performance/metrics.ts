import { app, powerMonitor } from 'electron'
import {
  HEAVY_CPU_THRESHOLD_PERCENT,
  HEAVY_MEMORY_THRESHOLD_MB,
  type PulseSnapshot,
  type TabMemoryInfo
} from '@shared/types/performance'
import type { TabManager } from '@main/browser/tabManager'
import { getSettings } from '@main/storage/settings'

/**
 * Every number here comes from a real OS-level source — `app.getAppMetrics()`
 * (one entry per actual Chromium process: browser, GPU, and one per
 * WebContentsView) matched to a tab via `webContents.getOSProcessId()` — or
 * `powerMonitor.isOnBatteryPower()`. A sleeping tab has no process, so its
 * memory/CPU are `null`, never a fabricated zero.
 */
export function getPulseSnapshot(tabs: TabManager): PulseSnapshot {
  const metrics = app.getAppMetrics()
  const byPid = new Map(metrics.map((m) => [m.pid, m]))

  const tabInfos: TabMemoryInfo[] = tabs.getAllAcrossWorkspaces().map((tab) => {
    const pid = tabs.getOSProcessId(tab.id)
    const metric = pid !== null ? byPid.get(pid) : undefined
    const memoryMB = metric ? Math.round(metric.memory.workingSetSize / 1024) : null
    const cpuPercent = metric ? Math.round(metric.cpu.percentCPUUsage * 10) / 10 : null
    return {
      tabId: tab.id,
      pid,
      memoryMB,
      cpuPercent,
      isHeavy:
        (memoryMB !== null && memoryMB > HEAVY_MEMORY_THRESHOLD_MB) ||
        (cpuPercent !== null && cpuPercent > HEAVY_CPU_THRESHOLD_PERCENT)
    }
  })

  const totalMemoryMB = Math.round(
    metrics.reduce((sum, m) => sum + m.memory.workingSetSize / 1024, 0)
  )
  const settings = getSettings()

  return {
    totalMemoryMB,
    tabs: tabInfos,
    onBatteryPower: powerMonitor.isOnBatteryPower(),
    batterySaverEnabled: settings.batterySaverEnabled,
    autoBatterySaver: settings.autoBatterySaver,
    effectiveSleepAfterMinutes: tabs.getSleepAfterMinutes()
  }
}
