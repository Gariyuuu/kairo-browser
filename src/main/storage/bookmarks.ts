import type { BookmarkEntry } from '@shared/types/storage'
import { getDb } from './db'

function toEntry(r: {
  id: number
  url: string
  title: string
  favicon: string | null
  folder: string | null
  created_at: number
}): BookmarkEntry {
  return {
    id: r.id,
    url: r.url,
    title: r.title,
    favicon: r.favicon,
    folder: r.folder,
    createdAt: r.created_at
  }
}

export function getAllBookmarks(): BookmarkEntry[] {
  const rows = getDb()
    .prepare('SELECT * FROM bookmarks ORDER BY created_at DESC')
    .all() as Array<Parameters<typeof toEntry>[0]>
  return rows.map(toEntry)
}

export function addBookmark(
  url: string,
  title: string,
  favicon: string | null,
  folder: string | null = null
): BookmarkEntry {
  const now = Date.now()
  getDb()
    .prepare(
      `INSERT INTO bookmarks (url, title, favicon, folder, created_at) VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(url) DO UPDATE SET title = excluded.title, favicon = excluded.favicon`
    )
    .run(url, title, favicon, folder, now)
  const row = getDb().prepare('SELECT * FROM bookmarks WHERE url = ?').get(url) as Parameters<
    typeof toEntry
  >[0]
  return toEntry(row)
}

export function removeBookmark(url: string): void {
  getDb().prepare('DELETE FROM bookmarks WHERE url = ?').run(url)
}

export function isBookmarked(url: string): boolean {
  const row = getDb().prepare('SELECT 1 FROM bookmarks WHERE url = ?').get(url)
  return !!row
}
