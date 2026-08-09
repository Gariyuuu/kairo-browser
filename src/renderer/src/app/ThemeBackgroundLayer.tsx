import { useEffect, useState } from 'react'
import type { ThemeInfo } from '@shared/types/themes'
import './ThemeBackgroundLayer.css'

/**
 * Fixed, full-viewport layer painted behind the chrome shell. It's only
 * visible where the shell's own surfaces are translucent (surfaceOpacity <
 * 1 on the active theme) — the toolbar and sidebar read var(--kairo-surface)
 * / var(--kairo-surface-glass), which useThemeSync bakes that opacity into.
 * Tab content itself (a native WebContentsView, not DOM) always stays fully
 * opaque; a background image can never show through an actual web page,
 * which is correct — only the browser chrome, like every other browser's
 * "wallpaper" feature.
 *
 * Renders nothing for background.type === 'none' or when no Prism theme is
 * active, and mounts once in App.tsx (shared by both the chrome shell and
 * kairo:// internal pages, though internal pages currently render their own
 * opaque page background on top and so won't visibly show it).
 */
export function ThemeBackgroundLayer(): React.JSX.Element | null {
  const [theme, setTheme] = useState<ThemeInfo | null>(null)

  useEffect(() => {
    if (!window.kairo) return

    let cancelled = false
    let themes: ThemeInfo[] = []
    let themeId: string | null = null

    function resolve(): void {
      setTheme(themeId ? (themes.find((t) => t.id === themeId) ?? null) : null)
    }

    Promise.all([window.kairo.settings.get(), window.kairo.themes.getAll()]).then(
      ([settings, allThemes]) => {
        if (cancelled) return
        themeId = settings.themeId
        themes = allThemes
        resolve()
      }
    )

    const offSettings = window.kairo.settings.onChanged((settings) => {
      themeId = settings.themeId
      resolve()
    })
    const offThemes = window.kairo.themes.onChanged(() => {
      window.kairo?.themes.getAll().then((next) => {
        if (cancelled) return
        themes = next
        resolve()
      })
    })

    return () => {
      cancelled = true
      offSettings()
      offThemes()
    }
  }, [])

  if (!theme || theme.background.type === 'none') return null
  const bg = theme.background

  const imageStyle: React.CSSProperties =
    bg.type === 'image' && bg.imageDataUrl
      ? { backgroundImage: `url(${bg.imageDataUrl})` }
      : {
          backgroundImage: `linear-gradient(135deg, ${theme.accent}, ${theme.secondaryAccent})`
        }

  return (
    <div className="kairo-theme-bg" aria-hidden="true">
      <div
        className="kairo-theme-bg__image"
        style={{
          ...imageStyle,
          filter: `blur(${bg.blur}px) brightness(${bg.brightness}) contrast(${bg.contrast}) saturate(${bg.saturation})`,
          transform: bg.blur > 0 ? 'scale(1.08)' : undefined
        }}
      />
      {bg.overlayOpacity > 0 && (
        <div
          className="kairo-theme-bg__overlay"
          style={{ background: `rgba(0, 0, 0, ${bg.overlayOpacity})` }}
        />
      )}
    </div>
  )
}
