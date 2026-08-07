# Kairo — Roadmap

Semantic versioning. Each phase below is a release. Phases are built in order —
later phases assume earlier ones are solid, not stubbed.

- **0.1.0 — Genesis** *(this build)* — Real browser MVP: window, tabs, nav, chrome,
  history, bookmarks, downloads, session restore, early New Tab dashboard.
- **0.2.0 — Facet** — Full design system: theme variables, dark/OLED/light, accent
  system, polished tabs, context menus, animation language.
- **0.3.0 — Home** — New Tab dashboard: modular widgets, quick actions, recent
  pages/projects, drag/rearrange.
- **0.4.0 — Orbit** — Project Orbit: ~/Projects discovery/classification, project
  cards, Project Command Center, git status, VS Code/terminal/Claude Code launchers,
  localhost detection.
- **0.5.0 — Workspaces** — Workspace persistence, tab groups, vertical tabs,
  sleeping tabs, Tab Universe, split view.
- **0.6.0 — Modes** — Build/Focus/Markets/Anime/Drama/Gaming/Chill/Custom modes with
  independent memory (tabs, layout, background, accent).
- **0.7.0 — Prism** — Theme engine: theme wheel, background engine, time-based
  themes, custom theme editor, import/export.
- **0.8.0 — Shields** — Privacy: request blocking, privacy panel, per-site
  settings, permission manager, real (non-fabricated) block counters.
- **0.9.0 — Pulse** — Performance: tab sleeping, memory display, heavy-tab
  detection, performance/battery modes.
- **0.10.0 — Ask** — AI: provider-agnostic adapter architecture, AI sidebar, Ask
  Page, explicit per-use context sharing with a visible indicator.
- **0.11.0 — Polish** — Startup perf, animation pass, accessibility audit, error/
  empty states, keyboard-only pass.
- **1.0.0 — Launch** — macOS packaging (.dmg), app icon, signed build, README,
  first stable release.

## Ground rules for every phase

- No fake data: no fabricated stats, hardcoded "healthy" deployment badges, or
  placeholder AI responses. Unbuilt = hidden or clearly marked experimental.
- `typecheck`, `lint`, `test`, and a production `build` must pass before a phase
  is considered done.
- ~/Projects and everything in it is read-only. Discovery, git status, and
  metadata reads only — no writes, no installs, no commits, ever, without
  explicit per-action confirmation.
- Windows support is not built yet, but nothing in Phase 1's architecture is
  macOS-only beyond `titleBarStyle: 'hiddenInset'`, which is branched behind a
  platform check.
