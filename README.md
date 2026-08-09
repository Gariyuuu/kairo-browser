# Kairo

A personal, Chromium-based desktop browser built on Electron. Real browser
fundamentals (tabs, history, bookmarks, downloads), a project-aware home
surface ("Project Orbit") that reads `~/Projects`, workspaces and modes, a
full theme engine (Prism) with a live theme wheel and custom theme creator,
real tracker/ad blocking and a per-site permission manager (Shields), live
per-tab memory/CPU display and a battery saver mode (Pulse), and an
AI sidebar / Ask page backed by any OpenAI-compatible endpoint (Ask) — all
built on one custom design system.

This is a single-user personal project, not a product. See CLAUDE.md for the
full operating manual and DECISIONS.md/ARCHITECTURE.md for why it's built
the way it is.

## Status

Phases 1-11 (Genesis through Polish) are committed and working — see
PROJECT_STATE.md for the exact current state before assuming anything about
what's "done." macOS packaging (`pnpm dist:mac`) has been verified end to
end: it produces a real, launchable `.dmg`/`.app`, but the build is
**ad-hoc signed only** — there is no Apple Developer ID on this machine, so
it is not notarized and would trigger a Gatekeeper warning on any other
Mac. See DEPLOYMENT.md for exactly what that means and what real
distribution would require.

## Requirements

- Node.js + `pnpm` (repo uses `pnpm-workspace.yaml` / `pnpm-lock.yaml`)
- macOS (the only platform currently supported — see DEPLOYMENT.md)

## Quick start

```bash
pnpm install
pnpm dev
```

## Scripts

| Command | What it does |
|---|---|
| `pnpm dev` | Run the app in development (electron-vite, hot reload) |
| `pnpm build` | Production bundle build (does not package a `.app`) |
| `pnpm typecheck` | `tsc --noEmit` for both main/preload and renderer configs |
| `pnpm lint` | Currently broken — no ESLint config exists yet, see TESTING.md |
| `pnpm test` | Currently finds zero tests, see TESTING.md |
| `pnpm dist:mac` | Build + package for macOS via electron-builder into `release/` — verified working (real `.dmg`, launches, native SQLite module loads correctly), ad-hoc signed only, see DEPLOYMENT.md |

## Documentation map

This repo carries a canonical 17-file documentation set at its root, meant
to let a fresh session (human or AI) understand the project without any
prior chat history:

- **CLAUDE.md** — operating manual, conventions, hard "don't change this
  without review" rules
- **HANDOFF.md** — start here for onboarding a new session
- **PROJECT_STATE.md** — exact current stopping point (read this before
  touching anything)
- **TASKS.md** — phase-by-phase status
- **SESSION_LOG.md** — dated history of work sessions
- **CHANGELOG.md** — version/phase release notes
- **ARCHITECTURE.md** — process model, directory layout
- **FEATURES.md** — verified phase-by-phase feature status
- **DATABASE.md** — SQLite schema and data ownership
- **SECURITY.md** — the security model, including Project Orbit's
  filesystem access scope
- **DEPLOYMENT.md** — how (and whether) this gets built/packaged/run
- **TESTING.md** — how to test, current coverage (none)
- **DECISIONS.md** — dated architecture decisions
- **FILE_MAP.md** — annotated key-files guide
- **ROADMAP.md** — future phases
- **UI_SYSTEM.md** — design tokens, theming, component conventions

## License / distribution

None declared. `package.json` has `"private": true`. Not intended for
distribution as-is.
