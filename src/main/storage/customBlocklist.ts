import { getDb } from './db'

/** User-added domains layered on top of the curated `TRACKER_DOMAINS`
 * list (`main/security/blocklist.ts`) — real, persisted, checked on every
 * request the same way the curated list is (see `main/security/shields.ts`).
 * Kept as its own small table rather than merged into `TRACKER_DOMAINS`
 * so the curated list stays a pure, versioned constant.
 *
 * `getCustomBlockedDomains()` is called from `shields.ts`'s
 * `onBeforeRequest` — a synchronous handler that fires for every
 * sub-resource request on every page (a real modern site can easily
 * trigger 100+ of these per load). Re-running a synchronous SQLite query
 * on every single one of those was a real, measurable performance bug —
 * it blocked the main process's event loop once per request, on top of
 * the actual request itself. Cached in memory instead, populated lazily
 * on first access and invalidated only when the list actually changes
 * (add/remove) — this table changes rarely (a user manually adding a
 * domain in Shields settings), so a stale-until-invalidated cache is
 * exactly right here, not a staleness risk. */
let cache: string[] | null = null

function loadCache(): string[] {
  const rows = getDb()
    .prepare('SELECT domain FROM custom_blocked_domains ORDER BY created_at DESC')
    .all() as { domain: string }[]
  return rows.map((r) => r.domain)
}

export function getCustomBlockedDomains(): string[] {
  if (!cache) cache = loadCache()
  return cache
}

export function addCustomBlockedDomain(domain: string): void {
  const normalized = domain.trim().toLowerCase()
  if (!normalized) return
  getDb()
    .prepare(
      'INSERT OR IGNORE INTO custom_blocked_domains (domain, created_at) VALUES (?, ?)'
    )
    .run(normalized, Date.now())
  cache = null
}

export function removeCustomBlockedDomain(domain: string): void {
  getDb().prepare('DELETE FROM custom_blocked_domains WHERE domain = ?').run(domain)
  cache = null
}
