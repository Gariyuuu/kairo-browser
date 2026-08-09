import { useEffect, useState } from 'react'
import type { PulseSnapshot } from '@shared/types/performance'

/**
 * Polls the real per-process metrics snapshot (main/performance/metrics.ts)
 * every 3s — memory/CPU don't need sub-second freshness, and
 * `app.getAppMetrics()` has real per-call overhead across every Chromium
 * process, so this stays deliberately un-aggressive.
 */
export function usePulseSnapshot(enabled: boolean): PulseSnapshot | null {
  const [snapshot, setSnapshot] = useState<PulseSnapshot | null>(null)

  useEffect(() => {
    if (!enabled || !window.kairo) return
    let cancelled = false
    function poll(): void {
      window.kairo?.pulse.getSnapshot().then((next) => {
        if (!cancelled) setSnapshot(next)
      })
    }
    poll()
    const interval = setInterval(poll, 3000)
    return () => {
      cancelled = true
      clearInterval(interval)
    }
  }, [enabled])

  return snapshot
}
