import { useEffect } from 'react'
import type { KairoSettings } from '@shared/types/storage'
import type { ThemeInfo } from '@shared/types/themes'

type BaseTheme = 'dark' | 'oled' | 'light'

/** Mirrors tokens.css's hardcoded per-base values exactly, so surfaceOpacity
 * 1 / borderBrightness 1 / radius 10 (the defaults) reproduce the same pixel
 * values as having no theme engine at all — no visual regression when
 * settings.themeId is null. */
const BASE_SURFACE: Record<BaseTheme, { surface: string; surfaceRaised: string; glassAlpha: number }> = {
  dark: { surface: '#121218', surfaceRaised: '#191922', glassAlpha: 0.72 },
  oled: { surface: '#050505', surfaceRaised: '#0e0e0e', glassAlpha: 0.78 },
  light: { surface: '#ffffff', surfaceRaised: '#ececf2', glassAlpha: 0.78 }
}
const BASE_BORDER: Record<BaseTheme, { rgb: string; alpha: number; strongAlpha: number }> = {
  dark: { rgb: '255, 255, 255', alpha: 0.08, strongAlpha: 0.14 },
  oled: { rgb: '255, 255, 255', alpha: 0.1, strongAlpha: 0.18 },
  light: { rgb: '15, 15, 25', alpha: 0.08, strongAlpha: 0.14 }
}

function hexToRgb(hex: string): string {
  const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex)
  if (!m) return '0, 0, 0'
  return `${parseInt(m[1]!, 16)}, ${parseInt(m[2]!, 16)}, ${parseInt(m[3]!, 16)}`
}

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n))
}

function resolveDataTheme(theme: KairoSettings['theme']): BaseTheme {
  if (theme !== 'system') return theme
  return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark'
}

/**
 * Applies theme + accent + (when a Prism theme preset is active) the full
 * surface opacity / border brightness / radius / animation intensity / font
 * scale bundle to this renderer's document. Runs in every Kairo window (the
 * chrome shell and every kairo:// internal page each have their own
 * separate DOM/CSS instance, since tabs are independent WebContentsViews).
 */
function applyTheme(settings: KairoSettings, activeTheme: ThemeInfo | null): void {
  const root = document.documentElement
  const base = activeTheme?.base ?? resolveDataTheme(settings.theme)
  root.dataset.theme = base

  const accent = activeTheme?.accent ?? settings.accent
  root.style.setProperty('--kairo-accent', accent)
  root.style.setProperty('--kairo-accent-secondary', activeTheme?.secondaryAccent ?? accent)

  const surfaceOpacity = clamp(activeTheme?.surfaceOpacity ?? 1, 0, 1)
  const borderBrightness = clamp(activeTheme?.borderBrightness ?? 1, 0, 4)
  const s = BASE_SURFACE[base]
  const b = BASE_BORDER[base]
  root.style.setProperty('--kairo-surface', `rgba(${hexToRgb(s.surface)}, ${surfaceOpacity})`)
  root.style.setProperty(
    '--kairo-surface-raised',
    `rgba(${hexToRgb(s.surfaceRaised)}, ${surfaceOpacity})`
  )
  root.style.setProperty(
    '--kairo-surface-glass',
    `rgba(${hexToRgb(s.surface)}, ${clamp(s.glassAlpha * surfaceOpacity, 0, 1)})`
  )
  root.style.setProperty('--kairo-border', `rgba(${b.rgb}, ${clamp(b.alpha * borderBrightness, 0, 1)})`)
  root.style.setProperty(
    '--kairo-border-strong',
    `rgba(${b.rgb}, ${clamp(b.strongAlpha * borderBrightness, 0, 1)})`
  )

  const radius = activeTheme?.radius ?? 10
  const radiusFactor = radius / 10
  root.style.setProperty('--kairo-radius-sm', `${(6 * radiusFactor).toFixed(1)}px`)
  root.style.setProperty('--kairo-radius-md', `${radius}px`)
  root.style.setProperty('--kairo-radius-lg', `${(16 * radiusFactor).toFixed(1)}px`)

  const intensity = clamp(activeTheme?.animationIntensity ?? 1, 0, 2)
  root.style.setProperty('--kairo-duration-fast', `${Math.max(10, Math.round(120 * intensity))}ms`)
  root.style.setProperty('--kairo-duration', `${Math.max(15, Math.round(200 * intensity))}ms`)

  // A background image/gradient is painted behind the whole chrome shell
  // (ThemeBackgroundLayer) but is only visible through the toolbar/sidebar's
  // translucent surfaces — a flat semi-transparent panel over a busy photo
  // reads as muddy, so the same "a background is active" signal also turns
  // on a real frosted-glass blur on those surfaces, matching how Opera/Arc-
  // style browser wallpapers actually look. Zero cost when no background is
  // set: blur(0px) is a no-op.
  root.style.setProperty(
    '--kairo-backdrop-blur',
    activeTheme && activeTheme.background.type !== 'none' ? '20px' : '0px'
  )

  root.style.zoom = String(activeTheme?.fontScale ?? 1)
}

export function useThemeSync(): void {
  useEffect(() => {
    if (!window.kairo) return

    let cancelled = false
    let currentTheme: KairoSettings['theme'] = 'dark'
    let currentSettings: KairoSettings | null = null
    let themes: ThemeInfo[] = []

    function activeThemeFor(settings: KairoSettings): ThemeInfo | null {
      if (!settings.themeId) return null
      return themes.find((t) => t.id === settings.themeId) ?? null
    }

    function applyCurrent(): void {
      if (!currentSettings) return
      applyTheme(currentSettings, activeThemeFor(currentSettings))
    }

    Promise.all([window.kairo.settings.get(), window.kairo.themes.getAll()]).then(
      ([settings, allThemes]) => {
        if (cancelled) return
        currentTheme = settings.theme
        currentSettings = settings
        themes = allThemes
        applyCurrent()
      }
    )

    const offSettings = window.kairo.settings.onChanged((settings) => {
      currentTheme = settings.theme
      currentSettings = settings
      applyCurrent()
    })

    const offThemes = window.kairo.themes.onChanged(() => {
      window.kairo?.themes.getAll().then((next) => {
        if (cancelled) return
        themes = next
        applyCurrent()
      })
    })

    const media = window.matchMedia('(prefers-color-scheme: light)')
    const onSystemChange = (): void => {
      if (currentTheme === 'system') applyCurrent()
    }
    media.addEventListener('change', onSystemChange)

    return () => {
      cancelled = true
      offSettings()
      offThemes()
      media.removeEventListener('change', onSystemChange)
    }
  }, [])
}
