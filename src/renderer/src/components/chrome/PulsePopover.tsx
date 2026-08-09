import { useEffect, useRef, useState } from 'react'
import { Activity, BatteryCharging, Flame, RotateCw, X } from 'lucide-react'
import type { TabState } from '@shared/types/tabs'
import { usePulseSnapshot } from '@renderer/app/usePulseSnapshot'
import { useDismissableOverlay } from '@renderer/app/useDismissableOverlay'
import './PulsePopover.css'

function tabLabel(tabId: string, tabs: TabState[]): string {
  return tabs.find((t) => t.id === tabId)?.title || 'Untitled'
}

export function PulsePopover(): React.JSX.Element {
  const [open, setOpen] = useState(false)
  const pulse = usePulseSnapshot(open)
  const [allTabs, setAllTabs] = useState<TabState[]>([])
  const ref = useRef<HTMLDivElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)

  // Pulse spans every workspace (getAllAcrossWorkspaces), but useTabsStore
  // only tracks the *active* workspace's tabs — so titles for background-
  // workspace tabs need their own fetch, on the same cadence as the pulse
  // poll itself.
  useEffect(() => {
    if (!open || !window.kairo) return
    let cancelled = false
    function poll(): void {
      window.kairo?.tabs.getAllAcrossWorkspaces().then((next) => {
        if (!cancelled) setAllTabs(next)
      })
    }
    poll()
    const interval = setInterval(poll, 3000)
    return () => {
      cancelled = true
      clearInterval(interval)
    }
  }, [open])

  useEffect(() => {
    if (!open) return
    function onPointerDown(e: MouseEvent): void {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    window.addEventListener('mousedown', onPointerDown)
    return () => window.removeEventListener('mousedown', onPointerDown)
  }, [open])

  useDismissableOverlay(open, () => setOpen(false), panelRef)

  const heavyCount = pulse?.tabs.filter((t) => t.isHeavy).length ?? 0
  const sorted = pulse ? [...pulse.tabs].sort((a, b) => (b.memoryMB ?? 0) - (a.memoryMB ?? 0)) : []

  return (
    <div className="kairo-pulse" ref={ref}>
      <button
        className="kairo-pulse__trigger"
        aria-label="Pulse"
        data-tour="pulse"
        onClick={() => setOpen((v) => !v)}
      >
        <Activity size={15} />
        <span>Pulse</span>
        {heavyCount > 0 && <span className="kairo-pulse__badge">{heavyCount}</span>}
      </button>

      {open && (
        <div className="kairo-pulse__panel" ref={panelRef}>
          <p className="kairo-pulse__total">
            {pulse ? `${pulse.totalMemoryMB} MB across ${pulse.tabs.length} tab process${pulse.tabs.length === 1 ? '' : 'es'}` : 'Reading process metrics…'}
          </p>

          <div className="kairo-pulse__tabs">
            {sorted.map((t) => (
              <div key={t.tabId} className={`kairo-pulse__tab${t.isHeavy ? ' kairo-pulse__tab--heavy' : ''}`}>
                {t.isHeavy && <Flame size={11} className="kairo-pulse__flame" />}
                <span className="kairo-pulse__tab-name">{tabLabel(t.tabId, allTabs)}</span>
                <span className="kairo-pulse__tab-stat">
                  {t.memoryMB !== null ? `${t.memoryMB} MB` : 'asleep'}
                  {t.cpuPercent !== null && t.cpuPercent > 0 ? ` · ${t.cpuPercent}%` : ''}
                </span>
                {t.isHeavy && (
                  <span className="kairo-pulse__tab-actions">
                    <button
                      className="kairo-pulse__tab-action"
                      aria-label={`Reload ${tabLabel(t.tabId, allTabs)}`}
                      title="Reload this tab"
                      onClick={() => window.kairo?.tabs.reload(t.tabId)}
                    >
                      <RotateCw size={11} />
                    </button>
                    <button
                      className="kairo-pulse__tab-action"
                      aria-label={`Close ${tabLabel(t.tabId, allTabs)}`}
                      title="Close this tab"
                      onClick={() => {
                        window.kairo?.tabs.close(t.tabId)
                        window.kairo?.tabs.getAllAcrossWorkspaces().then(setAllTabs)
                      }}
                    >
                      <X size={11} />
                    </button>
                  </span>
                )}
              </div>
            ))}
            {sorted.length === 0 && <p className="kairo-pulse__empty">No tabs open</p>}
          </div>

          <div className="kairo-pulse__battery">
            <div className="kairo-pulse__battery-status">
              <BatteryCharging size={13} />
              <span>{pulse?.onBatteryPower ? 'On battery power' : 'On AC power'}</span>
            </div>

            <label className="kairo-pulse__toggle">
              <input
                type="checkbox"
                checked={pulse?.batterySaverEnabled ?? false}
                disabled={pulse?.autoBatterySaver}
                onChange={(e) => window.kairo?.settings.set('batterySaverEnabled', e.target.checked)}
              />
              Battery Saver {pulse?.effectiveSleepAfterMinutes === 5 ? '(sleeping tabs after 5m)' : ''}
            </label>
            <label className="kairo-pulse__toggle">
              <input
                type="checkbox"
                checked={pulse?.autoBatterySaver ?? false}
                onChange={(e) => window.kairo?.settings.set('autoBatterySaver', e.target.checked)}
              />
              Auto-enable when unplugged
            </label>
          </div>
        </div>
      )}
    </div>
  )
}
