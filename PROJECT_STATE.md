# Kairo — Project State

**Last verified:** 2026-08-07, later same day as the Phase 5 verification
above was written. Phase 6 (Modes) is now also finished, verified, and
committed. Read CLAUDE.md's warning about this repo moving fast before
trusting any "current state" claim as eternal — but as of this edit, the
tree is clean at the commit below.

## Current state (verified, not assumed)

- Commits, all `2026-08-07`: `c70c949` Genesis (0.1.0) → `dd37769` Facet
  (0.2.0) → `f9adf2b` Home (0.3.0) → `0220f63` Orbit (0.4.0) →
  `e11b78c` (documentation) → `18bc6fe` Workspaces (0.5.0) → `dceec82`
  (doc fixup) → **Modes (0.6.0, this session's commit)**.
- `package.json` version and `CHANGELOG.md`'s top entry both say `0.6.0`.
- `pnpm typecheck` and `pnpm build` both pass — confirmed directly.
- Phase 6 was verified beyond typecheck/build, same bar as every phase
  since Phase 1: launched the actual built app and drove it over CDP
  against real IPC round-trips, not just reading code:
  - All 7 built-in mode presets (Build/Focus/Markets/Anime/Drama/Gaming/
    Chill) seed correctly on first run with `workspaceId: null`.
  - Activating a mode with no workspace yet correctly creates one, switches
    to it, and applies the mode's accent — confirmed the mode's
    `workspaceId` gets persisted back after first activation (lazy
    binding, not eager).
  - Distraction blocking: enabled blocking on Focus mode for a real domain,
    activated Focus, attempted navigation to that domain via
    `tabs.navigate` — confirmed it redirected to `kairo://blocked` with the
    right domain/url/modeId in the query string, confirmed the page
    resolved and displayed the mode's real name ("Blocked in Focus"),
    clicked the actual "Disable blocking & continue" button in that page's
    DOM (not just called the underlying IPC) and confirmed both that the
    mode's `distractionBlockingEnabled` flipped to `false` *and* that the
    original navigation completed (tab ended up on the real page, correct
    title).
  - Screenshot confirmed the sidebar ModeSwitcher renders all 7 mode icons,
    the active mode (Focus) highlighted in its own accent color (teal),
    the "Pinned" section relabeled to "FOCUS PINNED", and the workspace
    pills showing both the original and Focus-created workspaces.
  - Confirmed the mode edit popover opens with the right mode's current
    name pre-filled, 8 icon options, and 6 accent options.

## What Phase 6 actually built

Modes are deliberately a thin layer over Phase 5's Workspaces, not a
parallel system: each `ModeInfo` (`shared/types/modes.ts`) has a
`workspaceId` that starts `null` and gets created lazily on first
activation — picking a preset you never open doesn't spawn a workspace
nobody asked for. "Active mode" is never stored as separate state; it's
derived everywhere by matching a mode's `workspaceId` against
`tabs.getActiveWorkspaceId()` (`useActiveMode()` in
`renderer/app/useModesStore.ts`), so it structurally cannot desync from
reality the way a separately-tracked `activeModeId` could.

Activating a mode (`modes:activate` IPC handler in `main/ipc/handlers.ts`)
does three things: switches to (or creates) its workspace, sets
`settings.accent` to the mode's accent and broadcasts it, and lets the
renderer's existing accent-driven CSS do the rest — no separate
"mode-tinted background" system was built, because the existing
`color-mix(var(--kairo-accent) ...)` usage throughout the app (New Tab
gradient, active-tab dot, sidebar highlights) already makes each mode look
visually distinct for free.

Mode editing (`ModeEditPopover.tsx`): rename, icon (8-option picker
against a fixed `ModeIconKey` union, not free-form), accent (reuses the
same `ACCENT_PRESETS` as the global Appearance popover), pinned links
(mode-specific — `Sidebar.tsx` shows the active mode's `pinnedLinks` when
non-empty, else falls back to the generic `QUICK_LINKS`), and distraction
blocking.

Distraction blocking is a per-mode domain blocklist, **off by default even
for the built-in Focus preset** (the product requirement was "must be easy
to disable," which a default-on blocklist would work against on day one).
`TabManager.setNavigationBlockChecker()` (`main/browser/tabManager.ts`)
takes an injected callback — TabManager doesn't import the modes module,
keeping the dependency one-directional — wired up in
`main/ipc/handlers.ts`. Applied at **three** call sites, not just
`will-navigate`: `will-navigate` itself, `TabManager.create()`'s initial
`loadURL`, and `TabManager.navigate()`. This matters because Electron's
`will-navigate` does *not* fire for `loadURL()` calls initiated by our own
code (URL bar entry, tab creation) — only for renderer/page-initiated
navigation. Missing this would have left the two most common paths
(typing a blocked URL, opening a new tab to one) completely unblocked
while `will-navigate` gave a false sense of coverage. A blocked navigation
redirects to a real `kairo://blocked` page (`renderer/internal/
BlockedPage.tsx`) with one honest action — "Disable blocking & continue" —
no separate silent one-time bypass, matching "easy to disable, not easy to
covertly circumvent."

## What's NOT done

Everything from `0.7.0` onward per ROADMAP.md: theme wheel/Prism (Modes
got a basic accent-per-mode story, but no background images/wallpapers,
no time-based themes, no custom theme editor), Shields (real per-site
privacy panel — `security/permissions.ts` is still a blanket allow/deny
list), Pulse (memory display, heavy-tab detection, battery mode — tab
sleeping already exists from Phase 5), AI/Ask, Polish, and
packaging/Launch. Also not built, despite being mentioned in the original
product spec's Focus Mode description: a Pomodoro timer, task list, or
quick-notes system — Focus mode today only gets a distinct accent + empty
pinned links + optional distraction blocking, not a full "focus session"
feature set. No ESLint config exists (`pnpm lint` cannot run). Zero test
files exist despite `vitest` being configured. No git remote is configured
and none should be created without the repo owner's explicit say-so.

## Immediate next steps for whoever picks this up

1. Run `git status` and `git log --oneline` yourself before trusting any
   commit hash above.
2. Read ROADMAP.md for what `0.7.0 — Prism` actually requires before
   starting it.
3. Keep the "no fake data" invariant — every phase since Phase 1 has been
   verified via CDP against real running state, not just typechecked; hold
   new work to the same bar. In particular, don't let a future "Modes"
   extension (e.g. a Focus timer) fake its state — if it's not real and
   working, mark it experimental or don't ship the UI for it yet.
