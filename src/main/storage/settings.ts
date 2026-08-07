import { DEFAULT_SETTINGS, type KairoSettings } from '@shared/types/storage'
import { getDb } from './db'

export function getSettings(): KairoSettings {
  const rows = getDb().prepare('SELECT key, value FROM settings').all() as Array<{
    key: string
    value: string
  }>
  const stored = Object.fromEntries(rows.map((r) => [r.key, JSON.parse(r.value)]))
  return { ...DEFAULT_SETTINGS, ...stored }
}

export function setSetting<K extends keyof KairoSettings>(key: K, value: KairoSettings[K]): void {
  getDb()
    .prepare(
      'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value'
    )
    .run(key, JSON.stringify(value))
}
