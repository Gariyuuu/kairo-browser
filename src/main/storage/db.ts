import { app } from 'electron'
import { join } from 'node:path'
import Database from 'better-sqlite3'

let db: Database.Database | null = null

const SCHEMA = `
CREATE TABLE IF NOT EXISTS history (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  url TEXT NOT NULL,
  title TEXT NOT NULL DEFAULT '',
  favicon TEXT,
  visited_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_history_visited_at ON history(visited_at DESC);

CREATE TABLE IF NOT EXISTS bookmarks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  url TEXT NOT NULL,
  title TEXT NOT NULL DEFAULT '',
  favicon TEXT,
  folder TEXT,
  created_at INTEGER NOT NULL,
  UNIQUE(url)
);

CREATE TABLE IF NOT EXISTS downloads (
  id TEXT PRIMARY KEY,
  filename TEXT NOT NULL,
  path TEXT NOT NULL,
  url TEXT NOT NULL,
  source_url TEXT NOT NULL,
  status TEXT NOT NULL,
  received_bytes INTEGER NOT NULL DEFAULT 0,
  total_bytes INTEGER NOT NULL DEFAULT 0,
  started_at INTEGER NOT NULL,
  completed_at INTEGER
);

CREATE TABLE IF NOT EXISTS workspaces (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  color TEXT NOT NULL,
  position INTEGER NOT NULL,
  is_active INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS workspace_tabs (
  id TEXT PRIMARY KEY,
  workspace_id TEXT NOT NULL,
  position INTEGER NOT NULL,
  url TEXT NOT NULL,
  title TEXT NOT NULL DEFAULT '',
  pinned INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS modes (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  icon TEXT NOT NULL,
  accent TEXT NOT NULL,
  workspace_id TEXT,
  pinned_links_json TEXT NOT NULL DEFAULT '[]',
  distraction_blocking_enabled INTEGER NOT NULL DEFAULT 0,
  blocked_domains_json TEXT NOT NULL DEFAULT '[]',
  built_in INTEGER NOT NULL DEFAULT 0,
  position INTEGER NOT NULL,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS themes (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  base TEXT NOT NULL,
  accent TEXT NOT NULL,
  secondary_accent TEXT NOT NULL,
  background_json TEXT NOT NULL DEFAULT '{}',
  surface_opacity REAL NOT NULL DEFAULT 1,
  border_brightness REAL NOT NULL DEFAULT 1,
  radius INTEGER NOT NULL DEFAULT 10,
  animation_intensity REAL NOT NULL DEFAULT 1,
  font_scale REAL NOT NULL DEFAULT 1,
  built_in INTEGER NOT NULL DEFAULT 0,
  position INTEGER NOT NULL,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS site_shields (
  origin TEXT PRIMARY KEY,
  trackers_enabled INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS custom_blocked_domains (
  domain TEXT PRIMARY KEY,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS site_permissions (
  origin TEXT NOT NULL,
  permission TEXT NOT NULL,
  state TEXT NOT NULL,
  PRIMARY KEY (origin, permission)
);

CREATE TABLE IF NOT EXISTS ai_config (
  id TEXT PRIMARY KEY,
  base_url TEXT NOT NULL,
  model TEXT NOT NULL,
  api_key_encrypted TEXT
);

CREATE TABLE IF NOT EXISTS ai_conversations (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  messages_json TEXT NOT NULL DEFAULT '[]',
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_ai_conversations_updated_at ON ai_conversations(updated_at DESC);

CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS project_overrides (
  path TEXT PRIMARY KEY,
  category TEXT,
  status TEXT,
  favorite INTEGER NOT NULL DEFAULT 0,
  color TEXT,
  notes TEXT NOT NULL DEFAULT '',
  deployment_url TEXT
);
`

export function getDb(): Database.Database {
  if (db) return db
  const dbPath = join(app.getPath('userData'), 'kairo.db')
  db = new Database(dbPath)
  db.pragma('journal_mode = WAL')
  db.pragma('foreign_keys = ON')
  db.exec(SCHEMA)
  return db
}

export function closeDb(): void {
  db?.close()
  db = null
}
