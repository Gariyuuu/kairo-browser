import { useEffect, useRef } from 'react'

/**
 * Shared keyboard-accessibility behavior for every popover/overlay in the
 * app: Escape closes it, the first focusable element inside gets focus
 * when it opens, and focus returns to whatever was focused before it
 * opened (almost always the trigger button) when it closes. Before this,
 * every popover only closed on outside-click (mouse-only) and none
 * returned focus anywhere, which meant closing one with the keyboard was
 * either impossible or left focus stranded on a removed element.
 */
export function useDismissableOverlay(
  open: boolean,
  onClose: () => void,
  panelRef: React.RefObject<HTMLElement | null>
): void {
  const previouslyFocused = useRef<HTMLElement | null>(null)

  useEffect(() => {
    if (!open) return

    previouslyFocused.current = document.activeElement as HTMLElement | null
    const focusable = panelRef.current?.querySelector<HTMLElement>(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    )
    focusable?.focus()

    function onKeyDown(e: KeyboardEvent): void {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)

    return () => {
      window.removeEventListener('keydown', onKeyDown)
      previouslyFocused.current?.focus()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])
}
