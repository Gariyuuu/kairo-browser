import { useEffect } from 'react'

/**
 * Kairo's core browser shortcuts (Cmd+T, Cmd+W, Cmd+Shift+T, Cmd+R, Cmd+[/])
 * are registered as native application-menu accelerators in
 * main/browser/menu.ts, since those fire regardless of which WebContentsView
 * (chrome or an individual tab) currently has focus. This hook only handles
 * the one shortcut that needs to move focus inside the chrome UI itself.
 */
export function useKeyboardShortcuts(): void {
  useEffect(() => {
    return window.kairo?.shortcuts.onFocusUrlBar(() => {
      const input = document.getElementById('kairo-url-input') as HTMLInputElement | null
      input?.focus()
      input?.select()
    })
  }, [])
}
