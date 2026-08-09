import { useEffect, useMemo, useRef, useState } from 'react'
import { Moon, Search } from 'lucide-react'
import type { TabState } from '@shared/types/tabs'
import type { WorkspaceInfo } from '@shared/types/workspaces'
import { useDismissableOverlay } from '@renderer/app/useDismissableOverlay'
import './TabUniverse.css'

export function TabUniverse(): React.JSX.Element | null {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [tabs, setTabs] = useState<TabState[]>([])
  const [workspaces, setWorkspaces] = useState<WorkspaceInfo[]>([])
  const panelRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    return window.kairo?.shortcuts.onToggleTabUniverse(() => setOpen((v) => !v))
  }, [])

  useEffect(() => {
    // Same reason as OnboardingTour: the active tab's WebContentsView is a
    // native layer stacked on top of this chrome DOM, so this full-viewport
    // overlay is invisible underneath it unless detached while open.
    window.kairo?.tabs.setOverlayVisible(open)
  }, [open])

  useEffect(() => {
    if (!open) return
    setQuery('')
    Promise.all([window.kairo?.tabs.getAllAcrossWorkspaces(), window.kairo?.workspaces.getAll()]).then(
      ([t, w]) => {
        setTabs(t ?? [])
        setWorkspaces(w ?? [])
      }
    )
  }, [open])

  useDismissableOverlay(open, () => setOpen(false), panelRef)

  const grouped = useMemo(() => {
    const q = query.toLowerCase()
    const filtered = tabs.filter(
      (t) => t.title.toLowerCase().includes(q) || t.url.toLowerCase().includes(q)
    )
    return workspaces
      .map((ws) => ({ workspace: ws, tabs: filtered.filter((t) => t.workspaceId === ws.id) }))
      .filter((g) => g.tabs.length > 0)
  }, [tabs, workspaces, query])

  if (!open) return null

  async function activate(tab: TabState): Promise<void> {
    await window.kairo?.tabs.activate(tab.id)
    setOpen(false)
  }

  return (
    <div className="kairo-universe" onClick={() => setOpen(false)}>
      <div className="kairo-universe__panel" ref={panelRef} onClick={(e) => e.stopPropagation()}>
        <div className="kairo-universe__search">
          <Search size={14} />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search all tabs..."
          />
        </div>

        <div className="kairo-universe__groups">
          {grouped.length === 0 && <p className="kairo-universe__empty">No matching tabs.</p>}
          {grouped.map(({ workspace, tabs: wsTabs }) => (
            <div className="kairo-universe__group" key={workspace.id}>
              <p className="kairo-universe__group-label" style={{ color: workspace.color }}>
                {workspace.name}
              </p>
              <div className="kairo-universe__grid">
                {wsTabs.map((tab) => (
                  <button
                    key={tab.id}
                    className="kairo-universe__card"
                    onClick={() => activate(tab)}
                  >
                    {tab.isSleeping ? (
                      <Moon size={13} className="kairo-universe__sleep" />
                    ) : tab.favicon ? (
                      <img src={tab.favicon} alt="" />
                    ) : (
                      <span className="kairo-universe__favicon-placeholder" />
                    )}
                    <span className="kairo-universe__title">{tab.title || 'New Tab'}</span>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
