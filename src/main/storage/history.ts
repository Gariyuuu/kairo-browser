import type { HistoryEntry } from '@shared/types/storage'
import { getDb } from './db'

export function recordVisit(url: string, title: string, favicon: string | null): void {
  if (url.startsWith('kairo://') || url.startsWith('devtools://') || url === 'about:blank') return
  getDb()
    .prepare('INSERT INTO history (url, title, favicon, visited_at) VALUES (?, ?, ?, ?)')
    .run(url, title, favicon, Date.now())
}

export function getRecentHistory(limit = 100): HistoryEntry[] {
  const rows = getDb()
    .prepare('SELECT * FROM history ORDER BY visited_at DESC LIMIT ?')
    .all(limit) as Array<{
    id: number
    url: string
    title: string
    favicon: string | null
    visited_at: number
  }>
  return rows.map((r) => ({
    id: r.id,
    url: r.url,
    title: r.title,
    favicon: r.favicon,
    visitedAt: r.visited_at
  }))
}

export function searchHistory(query: string, limit = 50): HistoryEntry[] {
  const like = `%${query}%`
  const rows = getDb()
    .prepare(
      'SELECT * FROM history WHERE url LIKE ? OR title LIKE ? ORDER BY visited_at DESC LIMIT ?'
    )
    .all(like, like, limit) as Array<{
    id: number
    url: string
    title: string
    favicon: string | null
    visited_at: number
  }>
  return rows.map((r) => ({
    id: r.id,
    url: r.url,
    title: r.title,
    favicon: r.favicon,
    visitedAt: r.visited_at
  }))
}

export function clearHistory(): void {
  getDb().prepare('DELETE FROM history').run()
}

export function deleteHistoryEntry(id: number): void {
  getDb().prepare('DELETE FROM history WHERE id = ?').run(id)
}
