import { useEffect, useRef, useState } from 'react'
import { Check, Palette } from 'lucide-react'
import { ACCENT_PRESETS, type KairoSettings } from '@shared/types/storage'
import './AppearancePopover.css'

const THEME_OPTIONS: { value: KairoSettings['theme']; label: string }[] = [
  { value: 'dark', label: 'Dark' },
  { value: 'oled', label: 'OLED' },
  { value: 'light', label: 'Light' },
  { value: 'system', label: 'System' }
]

export function AppearancePopover({ collapsed }: { collapsed: boolean }): React.JSX.Element {
  const [open, setOpen] = useState(false)
  const [settings, setSettings] = useState<KairoSettings | null>(null)
  const ref = useRef<HTMLDivElement>(null)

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
        <div className="kairo-appearance__panel">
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
        </div>
      )}
    </div>
  )
}
