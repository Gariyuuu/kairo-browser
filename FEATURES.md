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
| Session restoration on relaunch | Superseded | Original implementation (`storage/sessions.ts`) was deleted in the uncommitted Phase 5 work in favor of a workspace-aware snapshot (`storage/workspaces.ts`). See PROJECT_STATE.md — this replacement is currently uncommitted and typecheck-broken, so as of the last commit (`0220f63`), the *original* flat-list session restore is what's actually shipped. |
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

## Phase 5 — Workspaces (0.5.0) — UNCOMMITTED, IN PROGRESS

See PROJECT_STATE.md (especially its "FINAL SNAPSHOT" section) and TASKS.md
for full detail — this section describes the state as understood partway
through this documentation pass; renderer work began later in the same
session and PROJECT_STATE.md's final snapshot is more current. Summary as
last observed: substantial main-process/preload implementation exists
(workspace CRUD, tab pinning/sleeping, split view, vertical layout, SQLite
schema, IPC wiring, menu entries); `preload/tab.ts` was initially out of
sync with the expanded API (causing a `pnpm typecheck` failure) but was
later updated; renderer UI then started landing (`ChromeShell.tsx`,
`Sidebar.tsx`, `TabBar.tsx`, new `WorkspacePills`/`VerticalTabList`
components and stores) but as of the final snapshot the build is broken —
`ChromeShell.tsx` imports a `TabUniverse` component that doesn't exist on
disk yet. From a user's perspective this phase is not currently runnable.

## Phases 0.6.0 and beyond

Not started — no code exists for Modes, Prism, Shields, Pulse, Ask, Polish,
or Launch packaging. See ROADMAP.md for the full phase list and TASKS.md for
what specifically is missing from each.
