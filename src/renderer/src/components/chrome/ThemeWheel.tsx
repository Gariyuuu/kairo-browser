import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Check, Clock, Plus, Settings2, Sparkles } from 'lucide-react'
import type { ThemeInfo } from '@shared/types/themes'
import { TIME_THEME_SCHEDULE } from '@shared/types/themes'
import { useThemesStore } from '@renderer/app/useThemesStore'
import { useDismissableOverlay } from '@renderer/app/useDismissableOverlay'
import { ThemeEditPopover } from './ThemeEditPopover'
import './ThemeWheel.css'

const RADIUS = 92

function wheelPosition(index: number, count: number): { x: number; y: number } {
  const angle = (index / count) * 2 * Math.PI - Math.PI / 2
  return { x: Math.cos(angle) * RADIUS, y: Math.sin(angle) * RADIUS }
}

export function ThemeWheel({ collapsed }: { collapsed: boolean }): React.JSX.Element {
  const init = useThemesStore((s) => s.init)
  const themes = useThemesStore((s) => s.themes)
  const activate = useThemesStore((s) => s.activate)
  const create = useThemesStore((s) => s.create)

  const [open, setOpen] = useState(false)
  const [previewId, setPreviewId] = useState<string | null | undefined>(undefined)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [activeThemeId, setActiveThemeId] = useState<string | null>(null)
  const [timeBasedEnabled, setTimeBasedEnabled] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const [panelStyle, setPanelStyle] = useState<React.CSSProperties>({})

  useEffect(() => {
    void init()
  }, [init])

  useEffect(() => {
    window.kairo?.settings.get().then((s) => {
      setActiveThemeId(s.themeId)
      setTimeBasedEnabled(s.timeBasedThemeEnabled)
    })
    return window.kairo?.settings.onChanged((s) => {
      setActiveThemeId(s.themeId)
      setTimeBasedEnabled(s.timeBasedThemeEnabled)
    })
  }, [])

  useEffect(() => {
    if (!open) return
    function onPointerDown(e: MouseEvent): void {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    window.addEventListener('mousedown', onPointerDown)
    return () => window.removeEventListener('mousedown', onPointerDown)
  }, [open])

  useDismissableOverlay(open, () => setOpen(false), panelRef)

  // The panel (a ~220px circular wheel plus labels/controls, up to ~400px
  // tall with the time-based schedule expanded) always opened upward at a
  // fixed offset regardless of how much room actually existed above the
  // trigger — a short window, or the trigger sitting near the top of a
  // scrolled sidebar, ran it off the top of the page entirely with no way
  // to see or dismiss it except clicking elsewhere. Measure real available
  // space on open and flip to opening downward, or clamp with a scrollbar,
  // whichever actually fits. Recomputes on resize too — the first version
  // of this fix only measured once on open, so resizing the window (or
  // anything else that moved the trigger) while the panel was already open
  // went stale and could still run off the page.
  useLayoutEffect(() => {
    if (!open) return
    const trigger = ref.current
    const panel = panelRef.current
    if (!trigger || !panel) return

    function reposition(): void {
      const triggerRect = trigger!.getBoundingClientRect()
      const panelHeight = panel!.scrollHeight
      // Clamped to 0: if the trigger itself sits at or above the top edge
      // (or the window is simply too short for this panel no matter what),
      // a negative space value would produce a nonsensical negative
      // max-height instead of a real, if imperfect, clamp.
      const spaceAbove = Math.max(0, triggerRect.top - 8)
      const spaceBelow = Math.max(0, window.innerHeight - triggerRect.bottom - 8)
      if (panelHeight <= spaceAbove) {
        setPanelStyle({ bottom: 'calc(100% + 8px)', top: 'auto', maxHeight: undefined, overflowY: undefined })
      } else if (panelHeight <= spaceBelow) {
        setPanelStyle({ top: 'calc(100% + 8px)', bottom: 'auto', maxHeight: undefined, overflowY: undefined })
      } else if (spaceBelow > spaceAbove) {
        setPanelStyle({ top: 'calc(100% + 8px)', bottom: 'auto', maxHeight: spaceBelow, overflowY: 'auto' })
      } else {
        setPanelStyle({ bottom: 'calc(100% + 8px)', top: 'auto', maxHeight: spaceAbove, overflowY: 'auto' })
      }
    }

    reposition()
    window.addEventListener('resize', reposition)
    return () => window.removeEventListener('resize', reposition)
  }, [open, timeBasedEnabled])

  const shown: ThemeInfo | null =
    previewId !== undefined
      ? (themes.find((t) => t.id === previewId) ?? null)
      : (themes.find((t) => t.id === activeThemeId) ?? null)

  return (
    <div className="kairo-theme-wheel" ref={ref}>
      <button
        className="kairo-theme-wheel__trigger"
        aria-label="Themes"
        data-tour="themes"
        onClick={() => setOpen((v) => !v)}
      >
        <Sparkles size={15} />
        {!collapsed && <span>Themes</span>}
      </button>

      {open && (
        <div className="kairo-theme-wheel__panel" ref={panelRef} style={panelStyle}>
          <div className="kairo-theme-wheel__ring">
            <button
              className={`kairo-theme-wheel__center${!activeThemeId ? ' kairo-theme-wheel__center--active' : ''}`}
              onClick={() => activate(null)}
              onMouseEnter={() => setPreviewId(null)}
              onMouseLeave={() => setPreviewId(undefined)}
              title="No preset (base theme)"
              aria-label="No preset (base theme)"
            >
              {shown ? (
                <span
                  className="kairo-theme-wheel__center-swatch"
                  style={{
                    background: `linear-gradient(135deg, ${shown.accent}, ${shown.secondaryAccent})`
                  }}
                />
              ) : (
                <span className="kairo-theme-wheel__center-label">None</span>
              )}
            </button>

            {themes.map((theme, i) => {
              const { x, y } = wheelPosition(i, themes.length)
              const isActive = theme.id === activeThemeId
              return (
                <div
                  key={theme.id}
                  className="kairo-theme-wheel__item-wrap"
                  style={{ transform: `translate(${x}px, ${y}px)` }}
                >
                  <button
                    className={`kairo-theme-wheel__item${isActive ? ' kairo-theme-wheel__item--active' : ''}`}
                    style={{
                      background: `linear-gradient(135deg, ${theme.accent}, ${theme.secondaryAccent})`
                    }}
                    onClick={() => activate(theme.id)}
                    onMouseEnter={() => setPreviewId(theme.id)}
                    onMouseLeave={() => setPreviewId(undefined)}
                    title={theme.name}
                    aria-label={`Activate ${theme.name} theme`}
                  >
                    {isActive && <Check size={11} strokeWidth={3} color="white" />}
                  </button>
                  <button
                    className="kairo-theme-wheel__edit"
                    aria-label={`Edit ${theme.name}`}
                    onClick={(e) => {
                      e.stopPropagation()
                      setEditingId(theme.id)
                    }}
                  >
                    <Settings2 size={9} />
                  </button>
                </div>
              )
            })}
          </div>

          <p className="kairo-theme-wheel__name">{shown?.name ?? 'No preset'}</p>

          <button
            className="kairo-theme-wheel__new"
            onClick={async () => {
              const theme = await create('New Theme')
              if (theme) setEditingId(theme.id)
            }}
          >
            <Plus size={12} /> New theme
          </button>

          <label className="kairo-theme-wheel__auto">
            <input
              type="checkbox"
              checked={timeBasedEnabled}
              onChange={(e) => window.kairo?.settings.set('timeBasedThemeEnabled', e.target.checked)}
            />
            <Clock size={11} />
            <span>Switch by time of day</span>
          </label>
          {timeBasedEnabled && (
            <p className="kairo-theme-wheel__schedule">
              {TIME_THEME_SCHEDULE.map(
                (slot) => `${slot.label} ${slot.hour === 0 ? '12am' : slot.hour <= 12 ? `${slot.hour}am` : `${slot.hour - 12}pm`}`
              ).join(' · ')}
            </p>
          )}
        </div>
      )}

      {editingId && (
        <ThemeEditPopover
          theme={themes.find((t) => t.id === editingId) ?? null}
          onClose={() => setEditingId(null)}
          onCloned={(newId) => setEditingId(newId)}
        />
      )}
    </div>
  )
}
