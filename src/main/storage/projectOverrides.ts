import type { ProjectOverride } from '@shared/types/projects'
import { getDb } from './db'

const EMPTY: ProjectOverride = {
  category: null,
  status: null,
  favorite: false,
  color: null,
  notes: '',
  deploymentUrl: null
}

export function getOverride(path: string): ProjectOverride {
  const row = getDb().prepare('SELECT * FROM project_overrides WHERE path = ?').get(path) as
    | {
        category: string | null
        status: string | null
        favorite: number
        color: string | null
        notes: string
        deployment_url: string | null
      }
    | undefined
  if (!row) return EMPTY
  return {
    category: row.category as ProjectOverride['category'],
    status: row.status as ProjectOverride['status'],
    favorite: !!row.favorite,
    color: row.color,
    notes: row.notes,
    deploymentUrl: row.deployment_url
  }
}

export function setOverride(path: string, patch: Partial<ProjectOverride>): ProjectOverride {
  const current = getOverride(path)
  const next: ProjectOverride = { ...current, ...patch }
  getDb()
    .prepare(
      `INSERT INTO project_overrides (path, category, status, favorite, color, notes, deployment_url)
       VALUES (@path, @category, @status, @favorite, @color, @notes, @deploymentUrl)
       ON CONFLICT(path) DO UPDATE SET
         category = excluded.category,
         status = excluded.status,
         favorite = excluded.favorite,
         color = excluded.color,
         notes = excluded.notes,
         deployment_url = excluded.deployment_url`
    )
    .run({
      path,
      category: next.category,
      status: next.status,
      favorite: next.favorite ? 1 : 0,
      color: next.color,
      notes: next.notes,
      deploymentUrl: next.deploymentUrl
    })
  return next
}
