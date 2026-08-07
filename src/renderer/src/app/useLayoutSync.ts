import { useEffect, useState } from 'react'
import type { KairoSettings } from '@shared/types/storage'

const TOOLBAR_HEIGHT_HORIZONTAL = '88px'
const TOOLBAR_HEIGHT_VERTICAL = '52px'

/** Mirrors main process's TOOLBAR_HEIGHT_HORIZONTAL/VERTICAL (shared/constants/layout.ts)
 * into a CSS var, so the chrome's own layout visually matches where main
 * process actually positions the tab WebContentsView. */
export function useLayoutSync(): 'horizontal' | 'vertical' {
  const [layout, setLayout] = useState<KairoSettings['tabLayout']>('horizontal')

  useEffect(() => {
    window.kairo?.settings.get().then((s) => setLayout(s.tabLayout))
    return window.kairo?.settings.onChanged((s) => setLayout(s.tabLayout))
  }, [])

  useEffect(() => {
    document.documentElement.style.setProperty(
      '--kairo-toolbar-height',
      layout === 'vertical' ? TOOLBAR_HEIGHT_VERTICAL : TOOLBAR_HEIGHT_HORIZONTAL
    )
  }, [layout])

  return layout
}
