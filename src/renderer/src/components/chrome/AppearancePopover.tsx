import { useEffect, useRef, useState } from 'react'
import { Check, Compass, Palette } from 'lucide-react'
import { ACCENT_PRESETS, SLEEP_TIMEOUT_OPTIONS, type KairoSettings } from '@shared/types/storage'
import { useDismissableOverlay } from '@renderer/app/useDismissableOverlay'
import { REPLAY_TOUR_EVENT } from '@renderer/app/OnboardingTour'
import './AppearancePopover.css'

const THEME_OPTIONS: { value: KairoSettings['theme']; label: string }[] = [
  { value: 'dark', label: 'Dark' },
  { value: 'oled', label: 'OLED' },
  { value: 'light', label: 'Light' },
  { value: 'system', label: 'System' }
]

function sleepLabel(minutes: number | null): string {
  if (minutes === null) return 'Never'
  if (minutes < 60) return `${minutes}m`
  return `${minutes / 60}h`
}

export function AppearancePopover({ collapsed }: { collapsed: boolean }): React.JSX.Element {
  const [open, setOpen] = useState(false)
  const [settings, setSettings] = useState<KairoSettings | null>(null)
  const ref = useRef<HTMLDivElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    window.kairo?.settings.get().then(setSettings)
    return window.kairo?.settings.onChanged(setSettings)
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

  return (
    <div className="kairo-appearance" ref={ref}>
      <button
        className="kairo-appearance__trigger"
        aria-label="Appearance"
        onClick={() => setOpen((v) => !v)}
      >
        <Palette size={15} />
        {!collapsed && <span>Appearance</span>}
      </button>

      {open && settings && (
        <div className="kairo-appearance__panel" ref={panelRef}>
          <p className="kairo-appearance__label">Theme</p>
          <div className="kairo-appearance__themes">
            {THEME_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                className={`kairo-appearance__theme${settings.theme === opt.value ? ' kairo-appearance__theme--active' : ''}`}
                onClick={() => window.kairo?.settings.set('theme', opt.value)}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <p className="kairo-appearance__label">Accent</p>
          <div className="kairo-appearance__accents">
            {ACCENT_PRESETS.map((color) => (
              <button
                key={color}
                className="kairo-appearance__accent"
                style={{ background: color }}
                aria-label={`Accent ${color}`}
                onClick={() => window.kairo?.settings.set('accent', color)}
              >
                {settings.accent === color && <Check size={12} strokeWidth={3} />}
              </button>
            ))}
          </div>

          <p className="kairo-appearance__label">Tabs</p>
          <div className="kairo-appearance__themes">
            {(['horizontal', 'vertical'] as const).map((opt) => (
              <button
                key={opt}
                className={`kairo-appearance__theme${settings.tabLayout === opt ? ' kairo-appearance__theme--active' : ''}`}
                onClick={() => window.kairo?.settings.set('tabLayout', opt)}
              >
                {opt === 'horizontal' ? 'Horizontal' : 'Vertical'}
              </button>
            ))}
          </div>

          <p className="kairo-appearance__label">Sleep inactive tabs after</p>
          <div className="kairo-appearance__themes">
            {SLEEP_TIMEOUT_OPTIONS.map((minutes) => (
              <button
                key={minutes ?? 'never'}
                className={`kairo-appearance__theme${settings.sleepAfterMinutes === minutes ? ' kairo-appearance__theme--active' : ''}`}
                onClick={() => window.kairo?.settings.set('sleepAfterMinutes', minutes)}
              >
                {sleepLabel(minutes)}
              </button>
            ))}
          </div>

          <p className="kairo-appearance__label">Sounds</p>
          <div className="kairo-appearance__themes">
            {([true, false] as const).map((value) => (
              <button
                key={String(value)}
                className={`kairo-appearance__theme${settings.soundsEnabled === value ? ' kairo-appearance__theme--active' : ''}`}
                onClick={() => window.kairo?.settings.set('soundsEnabled', value)}
              >
                {value ? 'On' : 'Off'}
              </button>
            ))}
          </div>

          <button
            className="kairo-appearance__replay-tour"
            onClick={() => {
              setOpen(false)
              window.dispatchEvent(new Event(REPLAY_TOUR_EVENT))
            }}
          >
            <Compass size={13} /> Take the tour
          </button>
        </div>
      )}
    </div>
  )
}
