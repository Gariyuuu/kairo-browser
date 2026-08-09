import { useEffect, useState } from 'react'
import './OnboardingTour.css'

interface TourStep {
  /** null = a centered intro/closing card with no spotlight cutout. */
  selector: string | null
  title: string
  description: string
}

const STEPS: TourStep[] = [
  {
    selector: null,
    title: 'Welcome to Kairo',
    description:
      "A personal command-center browser. This is a 30-second tour of what's actually here — every stop points at a real, working feature, not a mockup."
  },
  {
    selector: '[data-tour="url-bar"]',
    title: 'One bar for everything',
    description: 'Type a URL, search the web, open a project by name, or ask a question — all from here.'
  },
  {
    selector: '[data-tour="project-orbit"]',
    title: 'Project Orbit',
    description:
      'Reads your ~/Projects folder in real time — every repo, its real git status, and a one-click dev server. Read-only: Kairo never writes to your other projects.'
  },
  {
    selector: '[data-tour="modes"]',
    title: 'Modes',
    description:
      'Each mode bundles a workspace, its own pinned links, and optional distraction blocking. Switch your whole setup in one click.'
  },
  {
    selector: '[data-tour="themes"]',
    title: 'Themes',
    description:
      '14 built-in themes, or build your own — custom accent colors, backgrounds, and a live preview on hover.'
  },
  {
    selector: '[data-tour="pulse"]',
    title: 'Pulse',
    description: 'Real memory and CPU per tab, heavy-tab warnings, and a real Battery Saver mode.'
  },
  {
    selector: '[data-tour="ask"]',
    title: 'Ask',
    description:
      'Chat with any OpenAI-compatible model right inside the browser, with optional one-click page context sharing.'
  },
  {
    selector: null,
    title: "That's it",
    description:
      '⌘J opens Ask from anywhere. ⌘⇧Space searches every tab across every workspace. Replay this tour anytime from the Appearance popover.'
  }
]

/** Dispatched by AppearancePopover's "Replay tour" button — a plain DOM
 * event rather than a new store, since this is the only cross-component
 * trigger the tour needs. */
export const REPLAY_TOUR_EVENT = 'kairo:replay-tour'

export function OnboardingTour(): React.JSX.Element | null {
  const [active, setActive] = useState(false)
  const [stepIndex, setStepIndex] = useState(0)
  const [rect, setRect] = useState<DOMRect | null>(null)

  useEffect(() => {
    if (!window.kairo) return
    window.kairo.settings.get().then((s) => {
      if (!s.hasSeenOnboarding) {
        // Mark seen the moment the tour is triggered, not only once the
        // user clicks Skip/Done. If anything prevents them from actually
        // completing it — a rendering glitch, an accidental dismiss some
        // other way — marking on dismiss-only meant it would silently
        // re-fire on every single relaunch forever with no way out except
        // finding this exact code. Replay from the Appearance popover
        // still works regardless of this flag.
        window.kairo?.settings.set('hasSeenOnboarding', true)
        // Give the sidebar/toolbar a moment to finish their own real data
        // fetches (workspaces, modes, tabs) so the first spotlight target
        // actually exists in the DOM when the tour starts.
        setTimeout(() => {
          setStepIndex(0)
          setActive(true)
        }, 600)
      }
    })
  }, [])

  useEffect(() => {
    function onReplay(): void {
      setStepIndex(0)
      setActive(true)
    }
    window.addEventListener(REPLAY_TOUR_EVENT, onReplay)
    return () => window.removeEventListener(REPLAY_TOUR_EVENT, onReplay)
  }, [])

  useEffect(() => {
    // A tab's WebContentsView is a separate native layer stacked on top of
    // this chrome DOM within the content region — no CSS z-index makes this
    // overlay paint above it. Detach the active tab view while the tour is
    // open so it's actually visible instead of hidden underneath.
    window.kairo?.tabs.setOverlayVisible(active)
  }, [active])

  useEffect(() => {
    if (!active) return
    const step = STEPS[stepIndex]
    function update(): void {
      if (!step?.selector) {
        setRect(null)
        return
      }
      const el = document.querySelector(step.selector)
      setRect(el ? el.getBoundingClientRect() : null)
    }
    update()
    window.addEventListener('resize', update)
    return () => window.removeEventListener('resize', update)
  }, [active, stepIndex])

  function finish(): void {
    setActive(false)
    window.kairo?.settings.set('hasSeenOnboarding', true)
  }

  function next(): void {
    if (stepIndex >= STEPS.length - 1) {
      finish()
      return
    }
    setStepIndex((i) => i + 1)
  }

  function back(): void {
    setStepIndex((i) => Math.max(0, i - 1))
  }

  if (!active) return null
  const step = STEPS[stepIndex]!
  const isLast = stepIndex === STEPS.length - 1

  return (
    <div className="kairo-tour" role="dialog" aria-label="Kairo tour" aria-modal="true">
      {rect ? (
        <div
          className="kairo-tour__spotlight"
          style={{
            top: rect.top - 8,
            left: rect.left - 8,
            width: rect.width + 16,
            height: rect.height + 16
          }}
        />
      ) : (
        <div className="kairo-tour__dim" />
      )}

      <div className="kairo-tour__card">
        <p className="kairo-tour__progress">
          {stepIndex + 1} / {STEPS.length}
        </p>
        <h2 className="kairo-tour__title">{step.title}</h2>
        <p className="kairo-tour__description">{step.description}</p>
        <div className="kairo-tour__actions">
          <button className="kairo-tour__skip" onClick={finish}>
            Skip
          </button>
          <div className="kairo-tour__nav">
            {stepIndex > 0 && (
              <button className="kairo-tour__btn" onClick={back}>
                Back
              </button>
            )}
            <button className="kairo-tour__btn kairo-tour__btn--primary" onClick={next}>
              {isLast ? 'Done' : 'Next'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
