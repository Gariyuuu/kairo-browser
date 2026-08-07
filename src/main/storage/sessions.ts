import type { SessionTab } from '@shared/types/storage'
import { getDb } from './db'

const WINDOW_ID = 'main'

export function saveSessionTabs(tabs: SessionTab[]): void {
  const db = getDb()
  const clear = db.prepare('DELETE FROM session_tabs WHERE window_id = ?')
  const insert = db.prepare(
    `INSERT INTO session_tabs (window_id, position, url, title, is_active, pinned)
     VALUES (?, ?, ?, ?, ?, ?)`
  )
  const tx = db.transaction((rows: SessionTab[]) => {
    clear.run(WINDOW_ID)
    rows.forEach((tab, i) => {
      insert.run(WINDOW_ID, i, tab.url, tab.title, tab.isActive ? 1 : 0, tab.pinned ? 1 : 0)
    })
  })
  tx(tabs)
}

export function loadSessionTabs(): SessionTab[] {
  const rows = getDb()
    .prepare('SELECT * FROM session_tabs WHERE window_id = ? ORDER BY position ASC')
    .all(WINDOW_ID) as Array<{
    url: string
    title: string
    is_active: number
    pinned: number
  }>
  return rows.map((r) => ({
    url: r.url,
    title: r.title,
    isActive: !!r.is_active,
    pinned: !!r.pinned
  }))
}
