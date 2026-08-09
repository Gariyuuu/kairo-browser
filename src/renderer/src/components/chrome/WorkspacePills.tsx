import { useEffect, useState } from 'react'
import { Plus } from 'lucide-react'
import { useWorkspacesStore } from '@renderer/app/useWorkspacesStore'
import './WorkspacePills.css'

export function WorkspacePills({ compact = false }: { compact?: boolean }): React.JSX.Element {
  const init = useWorkspacesStore((s) => s.init)
  const workspaces = useWorkspacesStore((s) => s.workspaces)
  const activeWorkspaceId = useWorkspacesStore((s) => s.activeWorkspaceId)
  const switchTo = useWorkspacesStore((s) => s.switchTo)
  const create = useWorkspacesStore((s) => s.create)
  const [renamingId, setRenamingId] = useState<string | null>(null)
  const [draftName, setDraftName] = useState('')

  useEffect(() => {
    void init()
  }, [init])

  function startRename(id: string, currentName: string): void {
    setRenamingId(id)
    setDraftName(currentName)
  }

  function commitRename(id: string): void {
    if (draftName.trim()) window.kairo?.workspaces.rename(id, draftName.trim())
    setRenamingId(null)
  }

  return (
    <div className={`kairo-workspace-pills${compact ? ' kairo-workspace-pills--compact' : ''}`}>
      {workspaces.map((ws) => (
        <button
          key={ws.id}
          className={`kairo-workspace-pill${ws.id === activeWorkspaceId ? ' kairo-workspace-pill--active' : ''}`}
          style={{ '--pill-color': ws.color } as React.CSSProperties}
          onClick={() => switchTo(ws.id)}
          onDoubleClick={() => startRename(ws.id, ws.name)}
          title={ws.name}
          aria-label={`Switch to ${ws.name} workspace`}
        >
          <span className="kairo-workspace-pill__dot" />
          {!compact &&
            (renamingId === ws.id ? (
              <input
                autoFocus
                className="kairo-workspace-pill__input"
                value={draftName}
                onChange={(e) => setDraftName(e.target.value)}
                onBlur={() => commitRename(ws.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') commitRename(ws.id)
                  if (e.key === 'Escape') setRenamingId(null)
                }}
                onClick={(e) => e.stopPropagation()}
              />
            ) : (
              <span>{ws.name}</span>
            ))}
        </button>
      ))}
      <button
        className="kairo-workspace-pill kairo-workspace-pill--add"
        aria-label="New workspace"
        onClick={() => create('New Workspace')}
      >
        <Plus size={12} />
      </button>
    </div>
  )
}
