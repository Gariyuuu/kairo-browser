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
- **Phase 5 — Workspaces (0.5.0) — DONE.** Multi-workspace `TabManager`
  (create/rename/switch, `Cmd+1`-`9`), tab pinning, real tab sleeping
  (workspace-switch triggered + idle-timeout, frees the `WebContentsView`
  entirely rather than just hiding it), split view with a draggable divider,
  a real vertical tab layout (main-process bounds math and chrome CSS driven
  from the same layout setting, not just a visual reflow), and a Tab
  Universe overlay (`Cmd+Shift+Space`, fuzzy search across all workspaces).
  Session persistence rebuilt around `workspaces` + `workspace_tabs` SQLite
  tables (replacing the old flat `session_tabs`), restoring only the
  previously-active workspace's tabs as awake. Verified via CDP against a
  live running instance — workspace switch/sleep/wake, manual pin/sleep,
  split open/close, and a full graceful-close-then-relaunch persistence
  round-trip all confirmed against real state, not just typechecked. One
  real bug (active tab's URL could persist empty under a race) found and
  fixed during that verification — see PROJECT_STATE.md and CHANGELOG.md.
- **Phase 6 — Modes (0.6.0) — DONE.** Build/Focus/Markets/Anime/Drama/
  Gaming/Chill presets plus user-created Custom modes, each a thin layer
  over Phase 5 Workspaces (bound 1:1, workspace created lazily on first
  activation, "active mode" derived rather than separately tracked so it
  can't desync). Activating a mode switches workspace and applies its
  accent. Mode editing: rename/icon/accent/pinned sidebar links/distraction
  blocking. Distraction blocking (off by default, per-mode domain
  blocklist) enforced at all three navigation-initiating call sites, not
  just `will-navigate` — redirects to a real `kairo://blocked` page with a
  single honest disable-and-continue action. Verified via CDP: preset
  seeding, lazy workspace binding on activation, accent application, and
  the full block → blocked-page → disable → continue round-trip all
  confirmed against real state — see PROJECT_STATE.md and CHANGELOG.md.

## Not started (roadmap only, no code exists)

Per ROADMAP.md, in order:

- **0.7.0 — Prism** — Theme wheel, background engine, time-based themes,
  custom theme editor, import/export.
- **0.8.0 — Shields** — Privacy: request blocking, privacy panel, per-site
  settings, permission manager with real (non-fabricated) counters. Note:
  today's permission model (`security/permissions.ts`) is a blanket
  allow/deny-list, not per-site — Shields is meant to replace it. See
  SECURITY.md.
- **0.9.0 — Pulse** — Performance: tab sleeping already landed in Phase 5
  (workspace-switch + idle-timeout based), but Pulse per ROADMAP.md also
  covers memory display, heavy-tab detection, and battery mode — none of
  that exists yet.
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
