# Changelog

All notable changes to Kairo are documented here. Format loosely follows
[Keep a Changelog](https://keepachangelog.com/); versioning is semantic.

## [0.4.0] — Orbit — Unreleased

### Added
- Project Orbit (`kairo://projects`): read-only discovery and classification
  of everything under `~/Projects`. A directory only counts as a project if
  it has a real manifest signal (`package.json`, `.git`, `requirements.txt`,
  `pyproject.toml`, or `Cargo.toml`) — no hardcoded folder blacklist.
- Heuristic classification (AI/Game/Web App/Mobile App/Finance/Entertainment/
  Dev Tool/Research/Utility/Unknown) from dependencies and naming signals,
  always overridable per-project (persisted in SQLite).
- Project cards: category, framework, languages, git branch + modified
  count, dev-server running badge, last-modified time, README summary,
  favorite toggle, quick actions (Folder/VS Code/Terminal/Claude Code).
- Project Command Center: a 7-tab detail drawer — Overview (with status/
  category override), Git, Dev Server, Notes, Links, Activity (recent
  commits), Commands (package.json scripts with one-click copy).
- Real dev server management: start/stop via the project's own
  pnpm/yarn/npm/bun script, live output tail, and automatic port detection
  by watching stdout — not fabricated or hardcoded.
- Claude Code integration: "Launch Claude Code" and "Copy Project Context"
  (stack/branch/status/README/scripts/recent commits — never `.env` values).
- Cmd+Shift+P opens Project Orbit; a "Project Orbit" sidebar entry too.
- All project actions validate the target path actually resolves under
  `~/Projects` before touching the filesystem or spawning anything — see
  `projects/actions.ts`.
- Verified against the real `~/Projects` directory (37 projects, including
  Kairo itself, correctly discovered and classified) rather than fixture data.

### Improved
- N/A

### Fixed
- Suppressed noisy git stderr output (e.g. "No such remote 'origin'") that
  was leaking into the app's own log for projects without a configured
  remote — the read-only git helper already handles this case, it just
  shouldn't be visible.

## [0.3.0] — Home — 2026-08-07

### Added
- New Tab dashboard is now a real modular widget system: Recent, Favorites,
  and a new Downloads widget, each independently addable, removable, and
  drag-reorderable via an "Edit widgets" mode. Layout persists per-user in
  `homeWidgets` (SQLite-backed settings), synced live like the rest of
  settings.
- Extracted a shared `formatBytes` util so the Downloads page and the new
  Downloads widget don't duplicate formatting logic.

### Improved
- N/A

### Fixed
- N/A

## [0.2.0] — Facet — 2026-08-07

### Added
- Theme engine: dark / OLED / light / system, applied via CSS custom
  properties and synchronized live across the chrome shell and every
  `kairo://` internal page (each is a separate renderer, kept in sync over
  IPC through `settings:changed`).
- Accent color system — six presets, applied everywhere via `color-mix()`
  derived dim/glow/text variants rather than hardcoded shades.
- Appearance popover (theme + accent picker), reachable from the sidebar.
- Collapsible sidebar with Home + pinned quick-launch links; the toggle
  lives in the toolbar (a row that's never covered by tab content) rather
  than inside the sidebar itself, so it stays reachable when collapsed.
- Custom polished context menu for chrome UI (right-click a tab): New Tab,
  Duplicate Tab, Reload, Close Other Tabs, Close Tab.
- Native context menu for web page content (right-click inside a tab): back/
  forward/reload, link actions, copy selection, copy page URL, inspect
  element.
- Tab drag-to-reorder.
- Animation pass: tab enter, context/appearance menu open, sidebar
  expand, theme-switch color transition — all respecting `prefers-reduced-motion`.

### Improved
- URL bar no longer misidentifies `kairo://home/` (trailing slash from URL
  normalization) as a regular page — fixed both the New Tab placeholder
  detection and the "insecure" lock-icon styling, and removed the same bug
  from the closed-tabs stack.
- Removed a dead, unused "reopen closed tab" implementation left over in the
  renderer tab store — the real Cmd+Shift+T path is a native menu accelerator
  calling `TabManager.reopenLastClosed()` directly, so the renderer copy was
  never actually reachable.

## [0.1.0] — Genesis — 2026-08-07

### Added
- Electron + electron-vite + React + TypeScript project scaffold.
- Frameless macOS window with custom chrome (`titleBarStyle: hiddenInset`).
- Tab system backed by `WebContentsView`: new tab, close tab, switch tab,
  active-tab bounds management.
- URL bar with smart input (URL vs. search query detection), navigate,
  back/forward/refresh/stop.
- Favicon and page-title sync per tab.
- Core keyboard shortcuts (Cmd+T, Cmd+W, Cmd+L, Cmd+R, Cmd+[, Cmd+], Cmd+Shift+T).
- SQLite-backed local storage: history, bookmarks, sessions/downloads tables.
- Download handling with a basic download list.
- Session restoration (tabs reopen on relaunch).
- Early New Tab dashboard: greeting/clock, command input, quick actions.
- `SECURITY.md`, `ARCHITECTURE.md`, `ROADMAP.md` established.

### Improved
- N/A (first release)

### Fixed
- N/A (first release)
