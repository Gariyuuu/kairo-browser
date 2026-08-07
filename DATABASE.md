# Kairo — Database

**Update (2026-08-07, later same day):** Phase 5 shipped and is committed.
Every "uncommitted Phase 5" reference below describes what's now the actual,
final schema — read those as history of how it got here, not as
in-progress/pending. See DECISIONS.md for the (still-accurate, now settled)
call on shipping the `session_tabs` → `workspaces`/`workspace_tabs` change
with no migration.

## Engine

`better-sqlite3` (synchronous SQLite driver, rebuilt for Electron's Node ABI
via `electron-builder install-app-deps` in `postinstall`). Single file at
`app.getPath('userData')/kairo.db` — a per-OS-user local file, never synced
or shared. `journal_mode = WAL` and `foreign_keys = ON` pragmas set on open.
See `src/main/storage/db.ts`.

No ORM. Hand-written SQL via tagged `db.prepare(...)` statements, one module
per concern under `src/main/storage/`. Schema is defined as a single
`CREATE TABLE IF NOT EXISTS` block run on every `getDb()` call the first time
— there is no migration system; schema changes so far have been made by
editing the `CREATE TABLE` statements directly (see the `session_tabs` →
`workspaces`/`workspace_tabs` replacement in the uncommitted Phase 5 work —
this is a destructive schema change with no migration path: a user who had
data in the old `session_tabs` table would silently lose it, since the new
code never reads that table again and nothing copies data across. Worth
flagging if Phase 5 is finished and shipped — see DECISIONS.md).

## Schema (as of the current working tree, including uncommitted Phase 5 changes)

```sql
CREATE TABLE history (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  url TEXT NOT NULL,
  title TEXT NOT NULL DEFAULT '',
  favicon TEXT,
  visited_at INTEGER NOT NULL
);
-- indexed on visited_at DESC

CREATE TABLE bookmarks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  url TEXT NOT NULL,
  title TEXT NOT NULL DEFAULT '',
  favicon TEXT,
  folder TEXT,
  created_at INTEGER NOT NULL,
  UNIQUE(url)
);

CREATE TABLE downloads (
  id TEXT PRIMARY KEY,               -- randomUUID()
  filename TEXT NOT NULL,
  path TEXT NOT NULL,
  url TEXT NOT NULL,
  source_url TEXT NOT NULL,
  status TEXT NOT NULL,              -- 'progressing' | 'completed' | 'cancelled' | 'interrupted'
  received_bytes INTEGER NOT NULL DEFAULT 0,
  total_bytes INTEGER NOT NULL DEFAULT 0,
  started_at INTEGER NOT NULL,
  completed_at INTEGER
);

-- UNCOMMITTED (Phase 5 in progress) — replaces session_tabs below
CREATE TABLE workspaces (
  id TEXT PRIMARY KEY,               -- randomUUID()
  name TEXT NOT NULL,
  color TEXT NOT NULL,               -- one of ACCENT_PRESETS
  position INTEGER NOT NULL,
  is_active INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL
);

CREATE TABLE workspace_tabs (
  id TEXT PRIMARY KEY,               -- tab id, randomUUID()
  workspace_id TEXT NOT NULL,
  position INTEGER NOT NULL,
  url TEXT NOT NULL,
  title TEXT NOT NULL DEFAULT '',
  pinned INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL                -- JSON-encoded KairoSettings value
);

CREATE TABLE project_overrides (
  path TEXT PRIMARY KEY,             -- absolute path under ~/Projects, doubles as the "id"
  category TEXT,
  status TEXT,
  favorite INTEGER NOT NULL DEFAULT 0,
  color TEXT,
  notes TEXT NOT NULL DEFAULT '',
  deployment_url TEXT
);
```

At the last **committed** state (`0220f63`), the schema instead has a
`session_tabs` table (`window_id`, `position`, `url`, `title`, `is_active`,
`pinned`) — the flat single-list model that `workspaces`/`workspace_tabs`
replaces. If you're reading this at a point where Phase 5 hasn't landed yet,
that's the table that's actually live.

No `foreign key` constraints are declared between `workspace_tabs.workspace_id`
and `workspaces.id` despite `foreign_keys = ON` being set — this is a real
gap if Phase 5 ships as-is (an orphaned tab row pointing at a deleted
workspace id would not be rejected or cascaded).

## Data ownership and access pattern

- One `storage/*.ts` module per table (`history.ts`, `bookmarks.ts`,
  `downloads.ts`, `settings.ts`, `projectOverrides.ts`,
  `workspaces.ts` [uncommitted]) — main process only. Nothing in
  preload/renderer touches SQLite directly; all reads/writes go through IPC
  handlers in `main/ipc/handlers.ts` calling these modules.
- `settings` is a generic key-value store (JSON-encoded per value), typed at
  the boundary via `KairoSettings` (`shared/types/storage.ts`) merged over
  `DEFAULT_SETTINGS` — so adding a new setting key doesn't require a schema
  migration, just a new field in `KairoSettings`/`DEFAULT_SETTINGS`.
- `project_overrides` is keyed by absolute filesystem path, not a synthetic
  id — this ties the override row to wherever the project happens to live;
  moving/renaming a project directory would orphan its override with no
  cleanup path.

## What is NOT in this database

No user accounts, no auth, no remote sync, no analytics/telemetry tables. No
`.env`/secret values are ever persisted — Project Orbit only ever records the
*presence* of a `.env` file as a boolean-equivalent signal
(`hasEnvFile`/`hasEnvExample` on the in-memory `ProjectInfo`, which is not
itself persisted to SQLite — it's recomputed on every scan from
`discovery.ts`).

## Migrations

None exist. Schema changes are made by editing the single `CREATE TABLE IF
NOT EXISTS` block in `db.ts` directly, which is safe for additive changes
(new tables, new nullable columns via separate `ALTER TABLE` if ever added)
but not for the kind of table replacement Phase 5 is currently doing
(`session_tabs` → `workspaces`/`workspace_tabs`) — old data in the dropped
table's shape is simply never read again, not migrated. If this repo grows
real users' data worth preserving across schema shape changes, a real
migration mechanism (versioned migration files, `user_version` pragma check)
is a genuine gap, not just a style preference.
