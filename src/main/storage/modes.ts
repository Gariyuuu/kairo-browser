import { randomUUID } from 'node:crypto'
import { BUILT_IN_MODE_PRESETS, type ModeInfo, type ModeUpdatePatch } from '@shared/types/modes'
import { getDb } from './db'

interface ModeRow {
  id: string
  name: string
  icon: string
  accent: string
  workspace_id: string | null
  pinned_links_json: string
  distraction_blocking_enabled: number
  blocked_domains_json: string
  built_in: number
  position: number
}

function toModeInfo(row: ModeRow): ModeInfo {
  return {
    id: row.id,
    name: row.name,
    icon: row.icon as ModeInfo['icon'],
    accent: row.accent,
    workspaceId: row.workspace_id,
    pinnedLinks: JSON.parse(row.pinned_links_json),
    distractionBlockingEnabled: !!row.distraction_blocking_enabled,
    blockedDomains: JSON.parse(row.blocked_domains_json),
    builtIn: !!row.built_in,
    position: row.position
  }
}

/** Seeds the 7 built-in mode presets exactly once, only if no modes exist
 * yet (first run). Their workspaces are NOT created here — that happens
 * lazily on first activation, so picking a preset the user never opens
 * doesn't spawn a workspace nobody asked for. */
export function seedBuiltInModesIfEmpty(): void {
  const db = getDb()
  const count = (db.prepare('SELECT COUNT(*) as n FROM modes').get() as { n: number }).n
  if (count > 0) return

  const insert = db.prepare(
    `INSERT INTO modes (id, name, icon, accent, workspace_id, pinned_links_json, distraction_blocking_enabled, blocked_domains_json, built_in, position, created_at)
     VALUES (@id, @name, @icon, @accent, NULL, @pinnedLinksJson, 0, '[]', 1, @position, @createdAt)`
  )
  const tx = db.transaction(() => {
    BUILT_IN_MODE_PRESETS.forEach((preset, i) => {
      insert.run({
        id: randomUUID(),
        name: preset.name,
        icon: preset.icon,
        accent: preset.accent,
        pinnedLinksJson: JSON.stringify(preset.pinnedLinks),
        position: i,
        createdAt: Date.now()
      })
    })
  })
  tx()
}

export function getAllModes(): ModeInfo[] {
  const rows = getDb().prepare('SELECT * FROM modes ORDER BY position ASC').all() as ModeRow[]
  return rows.map(toModeInfo)
}

export function getMode(id: string): ModeInfo | null {
  const row = getDb().prepare('SELECT * FROM modes WHERE id = ?').get(id) as ModeRow | undefined
  return row ? toModeInfo(row) : null
}

export function createMode(name: string): ModeInfo {
  const db = getDb()
  const position = (db.prepare('SELECT COUNT(*) as n FROM modes').get() as { n: number }).n
  const id = randomUUID()
  db.prepare(
    `INSERT INTO modes (id, name, icon, accent, workspace_id, pinned_links_json, distraction_blocking_enabled, blocked_domains_json, built_in, position, created_at)
     VALUES (@id, @name, 'custom', '#7C9CFF', NULL, '[]', 0, '[]', 0, @position, @createdAt)`
  ).run({ id, name, position, createdAt: Date.now() })
  return getMode(id)!
}

export function updateMode(id: string, patch: ModeUpdatePatch): ModeInfo | null {
  const current = getMode(id)
  if (!current) return null
  const next: ModeInfo = { ...current, ...patch }
  getDb()
    .prepare(
      `UPDATE modes SET
         name = @name,
         icon = @icon,
         accent = @accent,
         workspace_id = @workspaceId,
         pinned_links_json = @pinnedLinksJson,
         distraction_blocking_enabled = @distractionBlockingEnabled,
         blocked_domains_json = @blockedDomainsJson
       WHERE id = @id`
    )
    .run({
      id,
      name: next.name,
      icon: next.icon,
      accent: next.accent,
      workspaceId: next.workspaceId,
      pinnedLinksJson: JSON.stringify(next.pinnedLinks),
      distractionBlockingEnabled: next.distractionBlockingEnabled ? 1 : 0,
      blockedDomainsJson: JSON.stringify(next.blockedDomains)
    })
  return getMode(id)
}

export function deleteMode(id: string): void {
  getDb().prepare('DELETE FROM modes WHERE id = ?').run(id)
}
