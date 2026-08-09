import { useEffect, useRef, useState } from 'react'
import { AIChatPanel } from '@renderer/ai/AIChatPanel'
import { useDismissableOverlay } from '@renderer/app/useDismissableOverlay'
import './AISidebar.css'

/**
 * A right-side drawer overlay, not a persistent flex child of the chrome
 * shell — matches TabUniverse's existing toggle pattern (Cmd+J here,
 * self-contained open state, Escape to close) rather than adding a new
 * `rightInset` to TabManager's bounds math, which would require pushing
 * live width changes to main on every open/close/resize for no real
 * layout benefit (tab content is a native WebContentsView, not DOM, so it
 * doesn't reflow around this the way a real flex sibling would need to).
 */
export function AISidebar(): React.JSX.Element | null {
  const [open, setOpen] = useState(false)
  const panelRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    return window.kairo?.shortcuts.onToggleAiSidebar(() => setOpen((v) => !v))
  }, [])

  useEffect(() => {
    // Same reason as OnboardingTour/TabUniverse: the active tab's
    // WebContentsView is a native layer stacked on top of this chrome DOM,
    // so this drawer would be invisible underneath it unless detached
    // while open (this file's own header comment already notes tab content
    // is a native view, not DOM — this closes the gap that left).
    window.kairo?.tabs.setOverlayVisible(open)
  }, [open])

  useDismissableOverlay(open, () => setOpen(false), panelRef)

  if (!open) return null

  return (
    <div className="kairo-ai-sidebar-backdrop" onClick={() => setOpen(false)}>
      <div className="kairo-ai-sidebar" ref={panelRef} onClick={(e) => e.stopPropagation()}>
        <AIChatPanel allowPageContext onClose={() => setOpen(false)} />
      </div>
    </div>
  )
}
