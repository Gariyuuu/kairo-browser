import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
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

  // Two positioning fixes already tried to keep this popover anchored to
  // its sidebar trigger and both left a real gap (a short window; a
  // resize while it was already open) — anchored positioning next to a
  // ~343px-tall circular wheel is inherently fragile against arbitrary
  // window sizes. Rendered as a centered backdrop overlay instead (the
  // same pattern `ThemeEditPopover` already uses): always fully visible
  // regardless of window size or where the trigger sits, no measurement
  // needed. Backdrop click closes it, matching `TabUniverse`/`AISidebar`.
  useDismissableOverlay(open, () => setOpen(false), panelRef)

  // Now that this renders as a full-viewport centered overlay (1.3.5)
  // instead of staying confined to the sidebar's own bounds, it's subject
  // to the same defect fixed for OnboardingTour/TabUniverse/AISidebar in
  // 1.3.2: a tab's WebContentsView is a native layer stacked on top of
  // this chrome DOM within the content region, so the centered panel
  // would render correctly but invisibly behind the active tab without
  // this. Missing this call is exactly what made 1.3.5 look like "themes
  // don't work" with only the sidebar's sliver of backdrop visible.
  useEffect(() => {
    window.kairo?.tabs.setOverlayVisible(open)
  }, [open])

  const shown: ThemeInfo | null =
    previewId !== undefined
      ? (themes.find((t) => t.id === previewId) ?? null)
      : (themes.find((t) => t.id === activeThemeId) ?? null)

  // Rendered via a portal to document.body rather than inline: .kairo-sidebar
  // has `backdrop-filter` (for the Prism background-visibility feature),
  // and per spec any ancestor with filter/backdrop-filter becomes the
  // containing block for `position: fixed` descendants — a fixed overlay
  // left inline here renders confined to the sidebar's own ~220px box
  // instead of the real viewport, which is exactly why the centered
  // overlay first tested broken (and, very likely, why the two prior
  // anchored-positioning attempts kept intermittently failing too).
  const panel = open
    ? createPortal(
        <div className="kairo-theme-wheel__backdrop" onClick={() => setOpen(false)}>
          <div className="kairo-theme-wheel__panel" ref={panelRef} onClick={(e) => e.stopPropagation()}>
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
        </div>,
        document.body
      )
    : null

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

      {panel}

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
