# Kairo — Features

Phase-by-phase, verified against actual code (not restated from prior notes).
"Verified" below means: read the implementation and/or ran it through
`pnpm build`/`pnpm typecheck`, not just "the commit message says so." Where a
feature could not be directly confirmed, it's marked so explicitly.

## Phase 1 — Genesis (0.1.0) — committed, verified

| Feature | Status | Where |
|---|---|---|
| Frameless macOS window, custom chrome | Verified | `windowManager.ts` (`titleBarStyle: 'hiddenInset'`) |
| Tabs via `WebContentsView` | Verified | `tabManager.ts` |
| URL bar, omnibox resolution (URL vs. search) | Verified | `navigation.ts` (`resolveOmniboxInput`), `URLBar.tsx` |
| Back/forward/reload/stop | Verified | `tabManager.ts` (`goBack`/`goForward`/`reload`/`stop`) |
| Favicon + title sync | Verified | `tabManager.ts` `wc.on('page-favicon-updated'/'page-title-updated')` |
| New tab / close tab / switch tab | Verified | `tabManager.ts` `create`/`close`/`activate` |
| Keyboard shortcuts (Cmd+T/W/L/R/[/]/Shift+T) | Verified | `menu.ts` accelerators |
| SQLite history/bookmarks/downloads | Verified | `storage/db.ts` schema, `storage/history.ts`, `bookmarks.ts`, `downloads.ts` |
| Download handling + list | Verified | `downloads/downloadManager.ts`, `internal/DownloadsPage.tsx` |
| Session restoration on relaunch | Verified | Rebuilt in Phase 5 around a workspace-aware snapshot (`storage/workspaces.ts`), replacing the original flat-list implementation (`storage/sessions.ts`, deleted). Verified via a real graceful-close-then-relaunch test — see PROJECT_STATE.md. |
| Early New Tab dashboard | Verified, superseded by Phase 3 | See below |

## Phase 2 — Facet (0.2.0) — committed, verified

| Feature | Status | Where |
|---|---|---|
| Theme engine: dark/OLED/light/system | Verified | `useThemeSync.ts`, `styles/tokens.css`, CSS custom properties |
| Live theme sync across all `kairo://` pages | Verified | `broadcastSettings` (`browser/broadcast.ts`) pushes to chrome + every tab's `WebContents`; tab preload only listens when on `kairo://` origin |
| Accent color system (6 presets, `color-mix()` derived) | Verified | `shared/types/storage.ts` `ACCENT_PRESETS`, `tokens.css` |
| Appearance popover | Verified | `components/chrome/AppearancePopover.tsx` |
| Collapsible sidebar | Verified | `components/chrome/Sidebar.tsx`, `setLeftInset` in `tabManager.ts` |
| Custom context menu (chrome UI) | Verified | `components/chrome/ContextMenu.tsx` |
| Native context menu (page content) | Verified | `tabManager.ts` `showPageContextMenu` |
| Tab drag-to-reorder | Verified | `tabManager.ts` `reorder`, `TabBar.tsx` |
| Animation pass, `prefers-reduced-motion` respected | Not independently re-verified visually (would require running the app); code paths for reduced-motion exist in CSS per CHANGELOG.md's description. Marked **inferred from CHANGELOG**, not re-derived from scratch. |

## Phase 3 — Home (0.3.0) — committed, verified

| Feature | Status | Where |
|---|---|---|
| Modular widget system (Recent/Favorites/Downloads) | Verified | `home/widgets/registry.ts`, `RecentWidget.tsx`, `FavoritesWidget.tsx`, `DownloadsWidget.tsx` |
| Add/remove/reorder widgets, "Edit widgets" mode | Verified | `home/NewTabPage.tsx` |
| Per-user persisted layout (`homeWidgets` setting) | Verified | `shared/types/storage.ts` (`HOME_WIDGET_IDS`, `homeWidgets` in `KairoSettings`) |
| Shared `formatBytes` util | Verified | `renderer/src/utils/formatBytes.ts` |

## Phase 4 — Orbit (0.4.0) — committed, verified

| Feature | Status | Where |
|---|---|---|
| `~/Projects` discovery, manifest-signal based | Verified | `projects/discovery.ts` `hasProjectManifest` — requires `package.json`, `.git`, `requirements.txt`, `pyproject.toml`, or `Cargo.toml`; no hardcoded folder blacklist |
| Heuristic classification (9 categories + Unknown) | Verified | `projects/classify.ts` |
| Per-project category override, persisted | Verified | `storage/projectOverrides.ts`, SQLite `project_overrides` table |
| Project cards (category, framework, git, dev-server badge, README summary, favorite) | Verified | `renderer/src/projects/ProjectCard.tsx` |
| Project Command Center, 7 tabs | Verified | `renderer/src/projects/ProjectCommandCenter.tsx` + `tabs/` (Overview/Git/DevServer/Notes/Links/Activity/Commands) |
| Real dev server start/stop, live log, port auto-detect | Verified | `projects/devServers.ts` — spawns the project's own `pnpm/yarn/npm/bun run <script>`, detects port from stdout via regex, no fabricated status |
| Claude Code launch + "Copy Project Context" | Verified | `projects/actions.ts` `launchClaudeCode`, `copyProjectContext` — context explicitly excludes `.env` contents/secret values (confirmed by reading the implementation, not just the comment) |
| Cmd+Shift+P → Project Orbit | Verified | `menu.ts` |
| All actions path-validated against `~/Projects` | Verified | `projects/actions.ts` `isValidProjectPath` used by every action before touching disk/spawning |
| "Verified against real ~/Projects, 37 projects" | **Not independently re-verified in this pass** — this specific claim comes from CHANGELOG.md and was not re-run against the current live `~/Projects` folder (which now includes projects created after Phase 4 shipped, and would return a different count). Treat the "37" figure as historical, not current. |

## Phase 5 — Workspaces (0.5.0) — DONE, verified via CDP

See PROJECT_STATE.md and SESSION_LOG.md's "Session 6" for full detail.
Multi-workspace `TabManager` (create/rename/switch, `Cmd+1`-`9`), tab
pinning, real tab sleeping (workspace-switch triggered + idle-timeout,
fully frees the `WebContentsView`), split view with a draggable divider, a
real vertical tab layout, and a Tab Universe overlay (`Cmd+Shift+Space`).
Renderer UI (`WorkspacePills`, `VerticalTabList`, `TabUniverse`,
`SplitDivider`) all built and wired in. Verified beyond typecheck/build: a
live running instance was driven over CDP to confirm workspace switch/
sleep/wake, manual pin/sleep, split open/close, and a full graceful-close→
relaunch persistence round-trip all work against real state.

## Phase 6 — Modes (0.6.0) — DONE, verified via CDP

See PROJECT_STATE.md and SESSION_LOG.md's "Session 7" for full detail.
Build/Focus/Markets/Anime/Drama/Gaming/Chill presets plus user-created
Custom modes, each bound to exactly one workspace (created lazily on first
activation, not eagerly for all 7 presets). Activating a mode switches
workspace and applies its accent; "active mode" is derived, never stored
separately. Mode editing (rename/icon/accent/pinned links/distraction
blocking) via `ModeEditPopover`. Distraction blocking is off by default
even for Focus, enforced at all three navigation call sites (not just
`will-navigate`, which doesn't fire for our own `loadURL()` calls),
redirects to a real `kairo://blocked` page with a single honest disable-
and-continue action. Verified beyond typecheck/build: preset seeding,
lazy workspace binding on activation, accent application, and the full
block → blocked-page → click-disable → continue round-trip all confirmed
against real state via CDP, including actually clicking the DOM button
rather than calling the underlying IPC method directly.

## Phases 0.6.0 and beyond

Not started — no code exists for Modes, Prism, Shields, Pulse, Ask, Polish,
or Launch packaging. See ROADMAP.md for the full phase list and TASKS.md for
what specifically is missing from each.
