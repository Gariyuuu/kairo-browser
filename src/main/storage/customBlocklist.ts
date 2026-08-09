import { getDb } from './db'

/** User-added domains layered on top of the curated `TRACKER_DOMAINS`
 * list (`main/security/blocklist.ts`) — real, persisted, checked on every
 * request the same way the curated list is (see `main/security/shields.ts`).
 * Kept as its own small table rather than merged into `TRACKER_DOMAINS`
 * so the curated list stays a pure, versioned constant. */

export function getCustomBlockedDomains(): string[] {
  const rows = getDb()
    .prepare('SELECT domain FROM custom_blocked_domains ORDER BY created_at DESC')
    .all() as { domain: string }[]
  return rows.map((r) => r.domain)
}

export function addCustomBlockedDomain(domain: string): void {
  const normalized = domain.trim().toLowerCase()
  if (!normalized) return
  getDb()
    .prepare(
      'INSERT OR IGNORE INTO custom_blocked_domains (domain, created_at) VALUES (?, ?)'
    )
    .run(normalized, Date.now())
}

export function removeCustomBlockedDomain(domain: string): void {
  getDb().prepare('DELETE FROM custom_blocked_domains WHERE domain = ?').run(domain)
}
