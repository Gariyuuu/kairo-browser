import type { ManagedPermission, PermissionState, SiteShieldsSettings } from '@shared/types/privacy'
import { getDb } from './db'

/** better-sqlite3 is synchronous, so these can be called directly from
 * Electron's synchronous permission handlers and the webRequest filter
 * (both fire on the hot path of every navigation/request) without needing
 * an in-memory cache layer. */

export function isTrackersEnabledForOrigin(origin: string): boolean {
  const row = getDb()
    .prepare('SELECT trackers_enabled FROM site_shields WHERE origin = ?')
    .get(origin) as { trackers_enabled: number } | undefined
  return row ? !!row.trackers_enabled : true
}

export function setTrackersEnabledForOrigin(origin: string, enabled: boolean): void {
  getDb()
    .prepare(
      `INSERT INTO site_shields (origin, trackers_enabled) VALUES (?, ?)
       ON CONFLICT(origin) DO UPDATE SET trackers_enabled = excluded.trackers_enabled`
    )
    .run(origin, enabled ? 1 : 0)
}

export function getPermissionOverride(origin: string, permission: string): PermissionState | null {
  const row = getDb()
    .prepare('SELECT state FROM site_permissions WHERE origin = ? AND permission = ?')
    .get(origin, permission) as { state: PermissionState } | undefined
  return row?.state ?? null
}

export function getAllPermissionOverrides(
  origin: string
): Partial<Record<ManagedPermission, PermissionState>> {
  const rows = getDb()
    .prepare('SELECT permission, state FROM site_permissions WHERE origin = ?')
    .all(origin) as { permission: ManagedPermission; state: PermissionState }[]
  const result: Partial<Record<ManagedPermission, PermissionState>> = {}
  for (const row of rows) result[row.permission] = row.state
  return result
}

export function setPermissionOverride(
  origin: string,
  permission: ManagedPermission,
  state: PermissionState | null
): void {
  if (state === null) {
    getDb()
      .prepare('DELETE FROM site_permissions WHERE origin = ? AND permission = ?')
      .run(origin, permission)
  } else {
    getDb()
      .prepare(
        `INSERT INTO site_permissions (origin, permission, state) VALUES (?, ?, ?)
         ON CONFLICT(origin, permission) DO UPDATE SET state = excluded.state`
      )
      .run(origin, permission, state)
  }
}

export function getSiteShieldsSettings(origin: string): SiteShieldsSettings {
  return {
    origin,
    trackersEnabled: isTrackersEnabledForOrigin(origin),
    permissions: getAllPermissionOverrides(origin)
  }
}
