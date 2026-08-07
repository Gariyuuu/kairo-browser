import type { DownloadEntry } from '@shared/types/storage'
import { getDb } from './db'

function toEntry(r: {
  id: string
  filename: string
  path: string
  url: string
  source_url: string
  status: string
  received_bytes: number
  total_bytes: number
  started_at: number
  completed_at: number | null
}): DownloadEntry {
  return {
    id: r.id,
    filename: r.filename,
    path: r.path,
    url: r.url,
    sourceUrl: r.source_url,
    status: r.status as DownloadEntry['status'],
    receivedBytes: r.received_bytes,
    totalBytes: r.total_bytes,
    startedAt: r.started_at,
    completedAt: r.completed_at
  }
}

export function upsertDownload(entry: DownloadEntry): void {
  getDb()
    .prepare(
      `INSERT INTO downloads (id, filename, path, url, source_url, status, received_bytes, total_bytes, started_at, completed_at)
       VALUES (@id, @filename, @path, @url, @sourceUrl, @status, @receivedBytes, @totalBytes, @startedAt, @completedAt)
       ON CONFLICT(id) DO UPDATE SET
         status = excluded.status,
         received_bytes = excluded.received_bytes,
         total_bytes = excluded.total_bytes,
         completed_at = excluded.completed_at`
    )
    .run(entry)
}

export function getAllDownloads(): DownloadEntry[] {
  const rows = getDb()
    .prepare('SELECT * FROM downloads ORDER BY started_at DESC')
    .all() as Array<Parameters<typeof toEntry>[0]>
  return rows.map(toEntry)
}
