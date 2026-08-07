import { useEffect } from 'react'
import type { KairoSettings } from '@shared/types/storage'

function resolveDataTheme(theme: KairoSettings['theme']): 'dark' | 'oled' | 'light' {
  if (theme !== 'system') return theme
  return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark'
}

function applyTheme(settings: KairoSettings): void {
  const root = document.documentElement
  root.dataset.theme = resolveDataTheme(settings.theme)
  root.style.setProperty('--kairo-accent', settings.accent)
}

/**
 * Applies theme + accent to this renderer's document. Runs in every Kairo
 * window (the chrome shell and every kairo:// internal page each have their
 * own separate DOM/CSS instance, since tabs are independent WebContentsViews)
 * — main process broadcasts settings changes to all of them via
 * window.kairo.settings.onChanged so switching themes anywhere applies
 * everywhere in the same frame.
 */
export function useThemeSync(): void {
  useEffect(() => {
    if (!window.kairo) return

    let cancelled = false
    let currentTheme: KairoSettings['theme'] = 'dark'

    window.kairo.settings.get().then((settings) => {
      if (cancelled) return
      currentTheme = settings.theme
      applyTheme(settings)
    })

    const offSettings = window.kairo.settings.onChanged((settings) => {
      currentTheme = settings.theme
      applyTheme(settings)
    })

    const media = window.matchMedia('(prefers-color-scheme: light)')
    const onSystemChange = (): void => {
      if (currentTheme === 'system') {
        document.documentElement.dataset.theme = resolveDataTheme('system')
      }
    }
    media.addEventListener('change', onSystemChange)

    return () => {
      cancelled = true
      offSettings()
      media.removeEventListener('change', onSystemChange)
    }
  }, [])
}
