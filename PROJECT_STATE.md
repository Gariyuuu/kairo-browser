# Kairo — Project State

**Last verified:** 2026-08-07, ~08:10 MST. Phase 5 (Workspaces), which the
previous version of this file described as broken/mid-flight, is now
finished, verified, and committed. Read CLAUDE.md's warning about this repo
moving fast before trusting any "current state" claim as eternal — but as of
this edit, the tree is clean at the commit below.

## Current state (verified, not assumed)

- **Five commits**, all `2026-08-07`: `c70c949` Genesis (0.1.0) →
  `dd37769` Facet (0.2.0) → `f9adf2b` Home (0.3.0) → `0220f63` Orbit (0.4.0)
  → **`<pending — see git log after this session's commit>` Workspaces
  (0.5.0)**. A separate documentation commit (`e11b78c`) sits between Orbit
  and Workspaces in history — see SESSION_LOG.md.
- `package.json` version and `CHANGELOG.md`'s top entry both say `0.5.0`.
- `pnpm typecheck` and `pnpm build` both pass at this state — confirmed
  directly, not inferred.
- Phase 5 was verified beyond typecheck/build: launched the actual built app
  (`electron out/main/index.js --remote-debugging-port=9222`) and drove it
  over the Chrome DevTools Protocol to confirm, against real IPC round-trips:
  - Creating a workspace, switching to it, switching back — the tab left
    behind correctly went to sleep (`isSleeping: true`, no live
    `WebContentsView`), the tab switched to correctly woke.
  - Manual pin, manual sleep, and wake-via-activate all changed real tab
    state as expected.
  - Split view: `openSplit`/`closeSplit` correctly attach/detach a second
    `WebContentsView` and report accurate `getSplitState()`.
  - **Full restart persistence**, end to end: created a second workspace and
    navigated a tab to a real URL, closed the window gracefully (via
    `window.kairo.window.close()`, not `pkill`, so the real `close` event
    fired), inspected the SQLite `workspaces`/`workspace_tabs` tables
    directly, then relaunched the process fresh and confirmed both
    workspaces and the correct active/sleeping tab state came back exactly
    as left.
  - Screenshots via `Page.captureScreenshot` confirmed the horizontal
    layout (workspace pills in the tab bar, pin icon on a pinned tab) and
    vertical layout (workspace pills + vertical tab list in the sidebar,
    toolbar shrunk to `TOOLBAR_HEIGHT_VERTICAL`) both render correctly.
- One real bug was found and fixed *during* this verification, not before
  it: the active tab's URL could persist as an empty string if
  `webContents.getURL()` was called at exactly the wrong moment (mid-
  navigation, or during window teardown when the native view can already be
  gone before the JS wrapper reports `isDestroyed()`). Fixed by making
  `TabManager.liveUrl()` fall back to the continuously-updated
  `tab.cachedUrl` whenever `getURL()` comes back empty, and by updating
  `cachedUrl` on `did-navigate`/`did-navigate-in-page` in addition to the
  existing `did-stop-loading` handler. See CHANGELOG.md's `[0.5.0]` entry
  and the comment directly on `liveUrl()` in `tabManager.ts`.

## What Phase 5 actually built

Full workspace model replacing the single flat tab list: `TabManager`
(`main/browser/tabManager.ts`) now owns multiple named workspaces, each with
independent tabs. Switching workspaces sleeps every tab in the one you're
leaving (frees its `WebContentsView` entirely, keeps only cached url/title/
favicon) and wakes only the previously-active tab of the one you're entering.
Also: tab pinning, an idle-timeout auto-sleep checker (pinned/audible/active/
split-visible tabs exempted, interval configurable via Appearance), split
view with a live draggable divider, a real vertical-tabs layout (not a CSS
reflow — `TOOLBAR_HEIGHT_HORIZONTAL`/`_VERTICAL` in
`shared/constants/layout.ts` drive both the chrome's CSS and main process's
actual `WebContentsView` bounds math, kept in sync via `useLayoutSync.ts`),
and a Tab Universe overlay (`Cmd+Shift+Space`) listing every tab across every
workspace with search. Persistence moved from the old flat `session_tabs`
table (deleted) to `workspaces` + `workspace_tabs`, restoring only the
previously-active workspace's tabs as awake on launch.

Renderer pieces: `WorkspacePills.tsx` (compact dots in the horizontal tab
bar; full pills with double-click-to-rename above the vertical tab list),
`VerticalTabList.tsx`, `TabUniverse.tsx`, `SplitDivider.tsx` (positioned via
a dedicated `.kairo-app__content` wrapper so its percentage-based `left` is
relative to the content region only, not the full body including the
sidebar — get this wrong and the divider drifts from where main process
actually splits the `WebContentsView`s).

## What's NOT done

Everything from `0.6.0` onward per ROADMAP.md: Modes, theme wheel/Prism,
Shields (real per-site privacy panel — today's `security/permissions.ts` is
still just a blanket allow/deny list), Pulse (memory display, heavy-tab
detection, battery mode — tab sleeping is Pulse-adjacent but was pulled
forward into Phase 5), AI/Ask, Polish, and packaging/Launch. No ESLint config
exists (`pnpm lint` cannot run). Zero test files exist despite `vitest` being
configured. No git remote is configured and none should be created without
the repo owner's explicit say-so.

## Immediate next steps for whoever picks this up

1. Run `git status` and `git log --oneline` yourself before trusting the
   commit hash above — this file was correct at the moment it was written,
   per CLAUDE.md's standing warning.
2. Read ROADMAP.md for what `0.6.0 — Modes` actually requires before
   starting it.
3. Keep the "no fake data" invariant (ROADMAP.md's ground rules) — Phase 5's
   sleep/pin/split state is all real, verified via CDP, not just typechecked;
   hold new work to the same bar.
