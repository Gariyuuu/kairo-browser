import { useEffect, useState } from 'react'
import { Plus, Settings2 } from 'lucide-react'
import { useModesStore, useActiveMode } from '@renderer/app/useModesStore'
import { useWorkspacesStore } from '@renderer/app/useWorkspacesStore'
import { MODE_ICONS } from './modeIcons'
import { ModeEditPopover } from './ModeEditPopover'
import './ModeSwitcher.css'

export function ModeSwitcher(): React.JSX.Element {
  const initModes = useModesStore((s) => s.init)
  const initWorkspaces = useWorkspacesStore((s) => s.init)
  const modes = useModesStore((s) => s.modes)
  const activate = useModesStore((s) => s.activate)
  const create = useModesStore((s) => s.create)
  const activeWorkspaceId = useWorkspacesStore((s) => s.activeWorkspaceId)
  const activeMode = useActiveMode(activeWorkspaceId)
  const [editingId, setEditingId] = useState<string | null>(null)

  useEffect(() => {
    void initModes()
    void initWorkspaces()
  }, [initModes, initWorkspaces])

  return (
    <div className="kairo-modes" data-tour="modes">
      {modes.map((mode) => {
        const Icon = MODE_ICONS[mode.icon]
        const isActive = mode.id === activeMode?.id
        return (
          <div key={mode.id} className="kairo-modes__item-wrap">
            <button
              className={`kairo-modes__item${isActive ? ' kairo-modes__item--active' : ''}`}
              style={{ '--mode-accent': mode.accent } as React.CSSProperties}
              onClick={() => activate(mode.id)}
              title={mode.name}
              aria-label={`Activate ${mode.name} mode`}
            >
              <Icon size={15} />
            </button>
            <button
              className="kairo-modes__edit"
              aria-label={`Edit ${mode.name}`}
              onClick={(e) => {
                e.stopPropagation()
                setEditingId(mode.id)
              }}
            >
              <Settings2 size={9} />
            </button>
          </div>
        )
      })}
      <button
        className="kairo-modes__item kairo-modes__item--add"
        aria-label="New mode"
        onClick={async () => {
          const mode = await create('New Mode')
          if (mode) setEditingId(mode.id)
        }}
      >
        <Plus size={14} />
      </button>

      {editingId && (
        <ModeEditPopover
          mode={modes.find((m) => m.id === editingId) ?? null}
          onClose={() => setEditingId(null)}
        />
      )}
    </div>
  )
}
