import type { WorkspaceInfo } from '@shared/types/workspaces'
import { getDb } from './db'

export interface RestoredTabRecord {
  id: string
  workspaceId: string
  url: string
  title: string
  pinned: boolean
  isActive: boolean
}

export interface WorkspaceSnapshot {
  workspaces: WorkspaceInfo[]
  activeWorkspaceId: string | null
  tabs: RestoredTabRecord[]
}

export function loadWorkspaceSnapshot(): WorkspaceSnapshot {
  const db = getDb()
  const workspaceRows = db
    .prepare('SELECT * FROM workspaces ORDER BY position ASC')
    .all() as Array<{
    id: string
    name: string
    color: string
    position: number
    is_active: number
  }>

  const tabRows = db.prepare('SELECT * FROM workspace_tabs ORDER BY position ASC').all() as Array<{
    id: string
    workspace_id: string
    url: string
    title: string
    pinned: number
    is_active: number
  }>

  return {
    workspaces: workspaceRows.map((w) => ({
      id: w.id,
      name: w.name,
      color: w.color,
      position: w.position
    })),
    activeWorkspaceId: workspaceRows.find((w) => w.is_active)?.id ?? null,
    tabs: tabRows.map((t) => ({
      id: t.id,
      workspaceId: t.workspace_id,
      url: t.url,
      title: t.title,
      pinned: !!t.pinned,
      isActive: !!t.is_active
    }))
  }
}

/** Full replace-all snapshot, written once on window close. */
export function saveWorkspaceSnapshot(snapshot: WorkspaceSnapshot): void {
  const db = getDb()
  const tx = db.transaction((s: WorkspaceSnapshot) => {
    db.prepare('DELETE FROM workspaces').run()
    db.prepare('DELETE FROM workspace_tabs').run()

    const insertWorkspace = db.prepare(
      `INSERT INTO workspaces (id, name, color, position, is_active, created_at)
       VALUES (@id, @name, @color, @position, @isActive, @createdAt)`
    )
    s.workspaces.forEach((w) => {
      insertWorkspace.run({
        id: w.id,
        name: w.name,
        color: w.color,
        position: w.position,
        isActive: w.id === s.activeWorkspaceId ? 1 : 0,
        createdAt: Date.now()
      })
    })

    const insertTab = db.prepare(
      `INSERT INTO workspace_tabs (id, workspace_id, position, url, title, pinned, is_active)
       VALUES (@id, @workspaceId, @position, @url, @title, @pinned, @isActive)`
    )
    s.tabs.forEach((t, i) => {
      insertTab.run({
        id: t.id,
        workspaceId: t.workspaceId,
        position: i,
        url: t.url,
        title: t.title,
        pinned: t.pinned ? 1 : 0,
        isActive: t.isActive ? 1 : 0
      })
    })
  })
  tx(snapshot)
}
