# Kairo — Tasks

Status legend: DONE (committed, verified working) / IN PROGRESS (uncommitted,
partially working) / NOT STARTED (roadmap only, no code).

See PROJECT_STATE.md for the live, timestamped snapshot of the uncommitted
work described here — that file is the source of truth for exact current
state; this file is the durable phase-tracking view.

## Completed (committed)

- **Phase 1 — Genesis (0.1.0, commit `c70c949`) — DONE.** Real browser MVP:
  frameless window, custom chrome, tabs backed by `WebContentsView`, URL bar
  with omnibox resolution, back/forward/reload/stop, favicon/title sync,
  keyboard shortcuts, SQLite history/bookmarks/downloads, session
  restoration, early New Tab page.
- **Phase 2 — Facet (0.2.0, commit `dd37769`) — DONE.** Theme engine
  (dark/OLED/light/system), accent color system, appearance popover,
  collapsible sidebar, custom + native context menus, tab drag-to-reorder,
  animation pass respecting `prefers-reduced-motion`.
- **Phase 3 — Home (0.3.0, commit `f9adf2b`) — DONE.** Modular New Tab
  widget system (Recent/Favorites/Downloads), persisted per-user widget
  layout, drag-reorderable.
- **Phase 4 — Orbit (0.4.0, commit `0220f63`) — DONE.** Project Orbit:
  `~/Projects` discovery (manifest-signal based, no hardcoded blacklist),
  heuristic classification, project cards, 7-tab Project Command Center
  (Overview/Git/Dev Server/Notes/Links/Activity/Commands), real dev server
  start/stop with live log tail and port auto-detection, Claude Code launch
  + context copy (secrets excluded), all filesystem-touching actions
  path-validated against `~/Projects`. Verified against the real
  `~/Projects` folder (37 projects) per CHANGELOG.md, not fixture data.

## In progress (uncommitted — see PROJECT_STATE.md for exact file list)

- **Phase 5 — Workspaces (0.5.0, target per ROADMAP.md) — IN PROGRESS,
  main-process/preload only, currently typecheck-broken.**
  - [x] SQLite schema: `workspaces` + `workspace_tabs` tables replacing
        `session_tabs` (`storage/db.ts`, `storage/workspaces.ts`)
  - [x] `TabManager` workspace model: multiple workspaces, per-workspace
        active tab, switching, create/rename/set-color/delete
  - [x] Tab pinning (`setPinned`)
  - [x] Tab sleeping: idle-timeout based (`sleepAfterMinutes` setting,
        `checkIdleSleep`), manual (`sleepTab`), pinned/audible/active tabs
        exempted
  - [x] Split view: `openSplit`/`closeSplit`/`getSplitState`, ratio-based
        bounds split
  - [x] Vertical tab layout support (`TOOLBAR_HEIGHT_VERTICAL` constant,
        `setTabLayout`) — main-process bounds math only
  - [x] IPC channels defined (`shared/constants/ipc.ts`) and handlers wired
        (`main/ipc/handlers.ts`)
  - [x] "Workspace" application menu (switch/create, `Cmd+1`-`9`) and "Tab
        Universe" shortcut (`Cmd+Shift+Space`) registered in `menu.ts`
  - [x] `preload/api.ts` and `preload/index.ts` updated with the new
        `window.kairo.workspaces` namespace and expanded `tabs` methods
  - [ ] **`preload/tab.ts` NOT updated to match** — this is why
        `pnpm typecheck` currently fails (see PROJECT_STATE.md for the exact
        error). Needs the same additions made to `index.ts`.
  - [ ] **Renderer UI was starting to land as this documentation pass
        ended** — `ChromeShell.tsx`, `Sidebar.tsx`, `TabBar.tsx`/`.css` were
        modified and new files (`useWorkspacesStore.ts`, `useLayoutSync.ts`,
        `WorkspacePills.tsx`/`.css`, `VerticalTabList.tsx`/`.css`) appeared,
        but the build is currently broken: `ChromeShell.tsx` imports a
        `TabUniverse` component that doesn't exist on disk yet. See
        PROJECT_STATE.md's "FINAL SNAPSHOT" section for the exact file list
        — this was still actively in progress when this documentation
        session ended and almost certainly moved further after.
  - [ ] "Tab groups" and "Tab Universe" (a picker/overview UI, per
        ROADMAP.md's Phase 5 description) have no implementation beyond the
        menu item/shortcut that broadcasts an event nothing listens for yet.

## Not started (roadmap only, no code exists)

Per ROADMAP.md, in order:

- **0.6.0 — Modes** — Build/Focus/Markets/Anime/Drama/Gaming/Chill/Custom
  modes with independent memory.
- **0.7.0 — Prism** — Theme wheel, background engine, time-based themes,
  custom theme editor, import/export.
- **0.8.0 — Shields** — Privacy: request blocking, privacy panel, per-site
  settings, permission manager with real (non-fabricated) counters. Note:
  today's permission model (`security/permissions.ts`) is a blanket
  allow/deny-list, not per-site — Shields is meant to replace it. See
  SECURITY.md.
- **0.9.0 — Pulse** — Performance: tab sleeping (partially prefigured by the
  uncommitted Phase 5 work above, but Pulse per ROADMAP.md also covers
  memory display, heavy-tab detection, battery modes — none of that exists),
  performance/battery modes.
- **0.10.0 — Ask** — AI: provider-agnostic adapter, AI sidebar, Ask Page,
  explicit per-use context sharing. No AI provider code exists anywhere in
  this repo yet — confirmed via search.
- **0.11.0 — Polish** — Startup perf, animation pass, accessibility audit,
  error/empty states, keyboard-only pass.
- **1.0.0 — Launch** — macOS packaging (`.dmg`), signed build, first stable
  release. `electron-builder` is a configured dependency
  (`dist:mac` script exists in `package.json`) but has never been run/
  verified in this repo — see DEPLOYMENT.md.

## Also outstanding (not phase work, but real gaps)

- No ESLint config exists — `pnpm lint` cannot run. Pre-existing since
  Phase 1.
- Zero test files exist despite `vitest` being configured — `pnpm test`
  exits 1 with "No test files found."
- No remote/CI exists for this repo at all.
