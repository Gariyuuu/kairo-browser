import { useEffect, useState } from 'react'
import { LayoutGrid, Plus } from 'lucide-react'
import type { HomeWidgetId } from '@shared/types/storage'
import { useActiveTabNavigate } from '@renderer/internal/useActiveTabNavigate'
import { useModesStore, useActiveMode } from '@renderer/app/useModesStore'
import { useWorkspacesStore } from '@renderer/app/useWorkspacesStore'
import { MODE_ICONS } from '@renderer/components/chrome/modeIcons'
import { useClock } from './useClock'
import { QUICK_LINKS } from './quickLinks'
import { WIDGET_REGISTRY } from './widgets/registry'
import { WidgetShell } from './widgets/WidgetShell'
import './NewTabPage.css'

function greeting(hour: number): string {
  if (hour < 5) return 'Late night'
  if (hour < 12) return 'Good morning'
  if (hour < 18) return 'Good afternoon'
  return 'Good evening'
}

export function NewTabPage(): React.JSX.Element {
  const now = useClock()
  const navigate = useActiveTabNavigate()
  const [query, setQuery] = useState('')
  const [widgetIds, setWidgetIds] = useState<HomeWidgetId[]>([])
  const [editMode, setEditMode] = useState(false)
  const [dragId, setDragId] = useState<HomeWidgetId | null>(null)
  const initModes = useModesStore((s) => s.init)
  const initWorkspaces = useWorkspacesStore((s) => s.init)
  const activeWorkspaceId = useWorkspacesStore((s) => s.activeWorkspaceId)
  const activeMode = useActiveMode(activeWorkspaceId)

  useEffect(() => {
    window.kairo?.settings.get().then((s) => setWidgetIds(s.homeWidgets))
    return window.kairo?.settings.onChanged((s) => setWidgetIds(s.homeWidgets))
  }, [])

  useEffect(() => {
    void initModes()
    void initWorkspaces()
  }, [initModes, initWorkspaces])

  function persist(next: HomeWidgetId[]): void {
    setWidgetIds(next)
    window.kairo?.settings.set('homeWidgets', next)
  }

  function handleDrop(targetId: HomeWidgetId): void {
    if (!dragId || dragId === targetId) return
    const next = [...widgetIds]
    const from = next.indexOf(dragId)
    const to = next.indexOf(targetId)
    if (from === -1 || to === -1) return
    next.splice(to, 0, ...next.splice(from, 1))
    persist(next)
  }

  const hiddenWidgets = (Object.keys(WIDGET_REGISTRY) as HomeWidgetId[]).filter(
    (id) => !widgetIds.includes(id)
  )

  return (
    <div className="kairo-newtab">
      <div className="kairo-newtab__top">
        <span className="kairo-newtab__clock">
          {now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </span>
        <span className="kairo-newtab__date">
          {now.toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' })}
        </span>
        {activeMode && (
          <span className="kairo-newtab__mode" style={{ '--mode-accent': activeMode.accent } as React.CSSProperties}>
            {(() => {
              const Icon = MODE_ICONS[activeMode.icon]
              return <Icon size={11} />
            })()}
            {activeMode.name}
          </span>
        )}
      </div>

      <div className="kairo-newtab__center">
        <h1 className="kairo-newtab__greeting">{greeting(now.getHours())}</h1>

        <form
          className="kairo-newtab__search"
          onSubmit={(e) => {
            e.preventDefault()
            if (query.trim()) navigate(query)
          }}
        >
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search, open a project, ask AI, or enter a command..."
          />
        </form>

        <div className="kairo-newtab__quicklinks">
          {QUICK_LINKS.map((link) => (
            <button key={link.url} onClick={() => navigate(link.url)}>
              {link.label}
            </button>
          ))}
        </div>
      </div>

      <div className="kairo-newtab__modules-header">
        <button
          className={`kairo-newtab__edit${editMode ? ' kairo-newtab__edit--active' : ''}`}
          onClick={() => setEditMode((v) => !v)}
        >
          <LayoutGrid size={12} />
          {editMode ? 'Done' : 'Edit widgets'}
        </button>
      </div>

      <div className="kairo-newtab__modules">
        {widgetIds.map((id) => (
          <WidgetShell
            key={id}
            widget={WIDGET_REGISTRY[id]}
            editMode={editMode}
            isDragging={dragId === id}
            onRemove={() => persist(widgetIds.filter((w) => w !== id))}
            onDragStart={() => setDragId(id)}
            onDragEnd={() => setDragId(null)}
            onDragOver={(e) => e.preventDefault()}
            onDrop={() => handleDrop(id)}
          />
        ))}
      </div>

      {editMode && hiddenWidgets.length > 0 && (
        <div className="kairo-newtab__add-row">
          {hiddenWidgets.map((id) => {
            const widget = WIDGET_REGISTRY[id]
            const Icon = widget.icon
            return (
              <button
                key={id}
                className="kairo-newtab__add-widget"
                onClick={() => persist([...widgetIds, id])}
              >
                <Plus size={12} />
                <Icon size={12} />
                {widget.label}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
