# Kairo — Session Log

Dated log of work sessions. Entries before today are reconstructed from
`git log` (commit timestamps/messages/diffs) — marked accordingly, since no
session log existed before this file was created. Entries from today's
documentation pass are directly observed.

---

## 2026-08-07 — Sessions 1-4 (reconstructed from git log)

All four phase commits land on the same calendar day, in sequence, roughly
15-90 minutes apart — consistent with one continuous build session (or four
back-to-back sessions same day), not multi-day work. Reconstructed from
`git log --stat`; no first-hand session notes exist for these, so scope
descriptions below are inferred from commit messages/diffs/CHANGELOG.md, not
from a contemporaneous log.

- **05:17:50 -0700 — commit `c70c949` — "Phase 1 (Genesis): real browser
  MVP".** Established the project (electron-vite + React 19 + TypeScript
  scaffold), `ARCHITECTURE.md`, `CHANGELOG.md`, `ROADMAP.md`, `SECURITY.md`,
  `.gitignore`, `electron.vite.config.ts`. First commit in the repo.
- **05:33:39 -0700 — commit `dd37769` — "Phase 2 (Facet): design system".**
  30 files changed. Theme engine, accent system, appearance popover,
  sidebar, context menus, tab drag-reorder, animation pass.
- **06:00:20 -0700 — commit `f9adf2b` — "Phase 3 (Home): modular New Tab
  dashboard".** 13 files changed. Widget system for the New Tab page.
- **07:03:16 -0700 — commit `0220f63` — "Phase 4 (Orbit): project discovery,
  classification, and Command Center".** 44 files changed, ~2,494 insertions
  — the largest single commit in the repo's history. Project Orbit end to
  end: discovery, classification, git integration, dev server management,
  Command Center UI.

## 2026-08-07 — Session 5 (this session, directly observed)

**Purpose:** create the canonical 17-file documentation set (this project
had only 4 of 17: `ARCHITECTURE.md`, `CHANGELOG.md`, `ROADMAP.md`,
`SECURITY.md`) and assess/handle 8 (turned out to be more, see below)
pre-existing uncommitted changes found at session start.

**What was found at session start:** the working tree had uncommitted,
in-progress work matching Phase 5 ("Workspaces") from `ROADMAP.md` — a
`TabManager` rewrite adding multi-workspace support, tab pinning/sleeping,
split view, and vertical tab layout, plus supporting SQLite schema, IPC
channels, and menu entries. This work was **actively being edited
concurrently** while this session ran — the set of uncommitted files grew
from 8 to 10 to 12 across three `git status` checks a few minutes apart (see
PROJECT_STATE.md for the exact progression). At the last check,
`pnpm typecheck` failed because `src/preload/tab.ts` hadn't yet been updated
to match a preload API surface that had just been expanded in
`src/preload/api.ts`/`src/preload/index.ts`.

**Decision made:** given the code was mid-edit by someone else in real time,
none of it was committed, fixed, or otherwise touched. It was left exactly as
found. This is documented precisely (not just "there were some changes") in
PROJECT_STATE.md and TASKS.md, including the exact typecheck failure.

**What was verified directly against code (not assumed) before writing
docs:**
- `discovery.ts`/`actions.ts`/`git.ts` — confirmed Project Orbit's
  `~/Projects` access is read-only except explicit user-initiated dev-server
  start/stop (which only runs the target project's own `package.json`
  script); `.env` files are checked for presence only, never read for
  content; every filesystem/shell-touching action re-validates the path is
  really under `~/Projects` server-side.
- `windowManager.ts`/`tabManager.ts` (`createView`) — confirmed
  `contextIsolation`/`sandbox`/`nodeIntegration`/`webSecurity` settings match
  what SECURITY.md and ARCHITECTURE.md already claimed.
- `preload/tab.ts` — confirmed the `window.kairo` bridge is gated behind
  `location.protocol === 'kairo:'`, so arbitrary websites loaded in tabs get
  no privileged API surface at all.
- Grepped the whole `src/` tree for `debugger`/CDP/`remote` module/
  `webviewTag` usage — found none. Prior project notes mentioning "CDP
  usage" appear to refer loosely to Chromium-via-`WebContentsView` hosting,
  not literal Chrome DevTools Protocol debugger sessions.
- Ran `pnpm typecheck`, `pnpm lint`, `pnpm build`, `pnpm test` directly
  rather than assuming status from prior notes. Found: typecheck/build pass
  at the last committed state (`0220f63`) but typecheck fails against the
  in-progress uncommitted work (as of the last check); lint cannot run at
  all (no ESLint config exists — pre-existing, not new); zero test files
  exist anywhere in the repo despite `vitest` being configured.
- Scanned tracked and untracked files for secret-shaped strings (API keys,
  tokens, passwords, private key headers) — found none. No `.env` files
  present on disk; `.gitignore` already excludes `.env`, `.env.local`,
  `*.pem`, and the SQLite DB files.

**What was created:** `CLAUDE.md`, `PROJECT_STATE.md`, `TASKS.md`,
`HANDOFF.md`, `SESSION_LOG.md` (this file), `FEATURES.md`, `DATABASE.md`,
`DEPLOYMENT.md`, `TESTING.md`, `DECISIONS.md`, `FILE_MAP.md`, `README.md`,
`UI_SYSTEM.md` — bringing the doc set from 4/17 to 17/17. The 4 pre-existing
docs (`ARCHITECTURE.md`, `CHANGELOG.md`, `ROADMAP.md`, `SECURITY.md`) were
read in full and cross-checked against real code; no corrections were needed.

**End-of-session git state:** documentation committed as its own scoped
commit, separate from the (still uncommitted, still in-flight) Phase 5 source
changes. No remote exists; nothing was pushed. See PROJECT_STATE.md for the
exact final `git status`/`git log` output and HANDOFF.md for the next-session
prompt.

## 2026-08-07 — Session 6 (directly observed)

**Purpose:** finish Phase 5 ("Workspaces"), picking up exactly where the
in-flight work described in Session 5 above left off.

**What was done:** fixed `src/preload/tab.ts` to match the expanded
`KairoApi` surface (the desync Session 5 flagged as the typecheck failure);
built the missing `TabUniverse.tsx` overlay plus the rest of the renderer
side — `WorkspacePills.tsx`, `VerticalTabList.tsx`, `SplitDivider.tsx`,
`useLayoutSync.ts`, `useSplitState.ts`, Appearance popover additions for
vertical-tabs toggle and sleep-timeout, and wiring all of it into
`ChromeShell.tsx`/`Sidebar.tsx`/`TabBar.tsx`. Confirmed `pnpm typecheck` and
`pnpm build` both pass.

**Verification beyond typecheck/build:** launched the actual built app and
drove it over the Chrome DevTools Protocol (`--remote-debugging-port=9222`)
against real IPC — not just reading code. Confirmed: workspace create/
switch/sleep-on-leave/wake-on-return; manual pin/sleep/wake; split view
open/close with correct `getSplitState()`; and a full graceful-close →
relaunch persistence round-trip (inspected the SQLite `workspaces`/
`workspace_tabs` tables directly between the two runs). Screenshots via
`Page.captureScreenshot` confirmed both horizontal and vertical tab layouts
render correctly.

**Bug found and fixed during verification** (not before — this is exactly
why the CDP verification step exists rather than stopping at "it
typechecks"): the active tab's URL could persist as an empty string,
reproduced by creating a tab, navigating it, and closing the window
gracefully within ~1s. Root cause: `webContents.getURL()` can return `''`
in a narrow window during navigation or window teardown even when
`isDestroyed()` is still `false`. Fixed in `TabManager.liveUrl()` (fall back
to `cachedUrl` whenever `getURL()` is empty, not just when destroyed) and by
updating `cachedUrl` on `did-navigate`/`did-navigate-in-page`, not only
`did-stop-loading`. Re-verified the exact repro after the fix — persisted
correctly.

**Documentation updated to match:** PROJECT_STATE.md rewritten (Phase 5 done,
not mid-flight), TASKS.md (Phase 5 moved to "Completed"), HANDOFF.md (stale
"don't commit Phase 5" warnings and the `TabUniverse`-missing repro removed
from the next-session prompt), CHANGELOG.md (`[0.5.0] — Workspaces` entry),
`package.json` version bumped to `0.5.0`.

**End-of-session git state:** Phase 5 source + doc updates committed as one
commit following the `e11b78c` documentation commit. No remote exists;
nothing was pushed.

## 2026-08-07 — Session 7 (directly observed)

**Purpose:** Phase 6 ("Modes") from ROADMAP.md.

**Design decision made before writing code:** rather than building Modes as
a parallel system to Phase 5's Workspaces (separate tab memory, separate
persistence), scoped it as a thin layer on top — each mode binds to exactly
one workspace, created lazily on first activation rather than eagerly for
all 7 built-in presets (which would have spawned 7 workspaces on first run
before the user touched anything). "Active mode" is derived by matching a
mode's `workspaceId` against the current workspace rather than tracked as
separate state, specifically to avoid a whole class of desync bugs.

**What was built:** `shared/types/modes.ts` (`ModeInfo`, 7 built-in
presets with real, non-fabricated pinned links — Anime/Drama/Gaming/Markets
point at Project Orbit rather than inventing links to unbuilt AniBrief-
style integrations), `main/storage/modes.ts` (SQLite CRUD + one-time seed),
mode activation orchestration in `main/ipc/handlers.ts` (switch workspace +
apply accent + broadcast), distraction blocking (`TabManager
.setNavigationBlockChecker()`, injected callback so `TabManager` doesn't
import the modes module), `kairo://blocked` page, and renderer UI
(`ModeSwitcher.tsx`, `ModeEditPopover.tsx`, mode-aware sidebar pinned
links, New Tab mode badge).

**Bug caught by re-reading Electron's own event semantics before shipping,
not after:** `will-navigate` does not fire for `webContents.loadURL()`
calls initiated by our own main-process code — only for renderer/page-
initiated navigation. A distraction-blocking implementation that only
checked `will-navigate` would have silently failed to block the two most
common paths (typing a blocked URL into the address bar, opening a new tab
to one) while appearing to work in casual testing (clicking a link on an
already-loaded blocked-adjacent page). Applied the same block check at all
three loadURL-adjacent call sites (`will-navigate`, `TabManager.create()`,
`TabManager.navigate()`) before considering this done.

**Verification beyond typecheck/build:** launched the built app and drove
it over CDP. Confirmed: all 7 presets seed with `workspaceId: null`;
activating Build mode creates its workspace, switches to it, applies its
accent, and persists the new `workspaceId` back onto the mode record;
enabling blocking on Focus for a real domain and navigating there via
`tabs.navigate` correctly redirects to `kairo://blocked` with the right
query params; the page resolves and displays the real mode name; clicking
the actual "Disable blocking & continue" button in the page's DOM (not
just calling the IPC method directly) correctly both disables the mode's
blocking and completes the original navigation. Screenshot confirmed the
ModeSwitcher renders all 7 icons with the active mode highlighted in its
own accent color, and the sidebar's "Pinned" label correctly changes to
reflect the active mode's name.

**Documentation updated to match:** PROJECT_STATE.md rewritten for Phase 6,
TASKS.md (Phase 6 moved to "Completed"), CHANGELOG.md (`[0.6.0] — Modes`
entry), `package.json` version bumped to `0.6.0`.

**End-of-session git state:** Phase 6 source + doc updates committed as one
commit. No remote exists; nothing was pushed.

## 2026-08-08 — Session 8 (directly observed)

**Purpose:** Phase 7 ("Prism") from ROADMAP.md — the theme system.

**Design decisions made before writing code:** (1) Prism is additive to
Phase 2's `theme`/`accent` settings, not a replacement — `settings.themeId`
is `null` by default and the old system keeps working standalone; a
`ThemeInfo` preset is an optional richer layer on top. (2) The surface/
border opacity-and-brightness math is keyed off hardcoded per-base hex
constants that exactly mirror `tokens.css`'s existing values, specifically
so that the *default* theme state (`surfaceOpacity: 1`, `borderBrightness:
1`, `radius: 10`) reproduces pixel-identical output to pre-Phase-7 — this
was verified directly via CDP, not assumed. (3) Deliberately skipped "tab
style"/"sidebar style" controls from the spec's section 20 — no real
structural variants exist behind them in this codebase, and a selector
with no real effect would be exactly the kind of fabricated UI the product
spec explicitly rules out. (4) The background engine only paints behind
browser chrome (toolbar/sidebar), never behind tab content, because tab
content is a native `WebContentsView` composited by the OS — a CSS
background literally cannot show through it, so scoping to chrome-only
isn't a limitation, it's the only place a real effect exists. (5) "Hover
to preview" on the Theme Wheel updates only a local preview swatch, never
a global broadcast — hovering across many wheel segments quickly never
fights the real active theme. (6) Editing a built-in preset transparently
forks a real, independent custom theme on the first field change (same
storage path as user-created themes), rather than either silently no-op'ing
or allowing built-in rows to mutate.

**What was built:** `shared/types/themes.ts` (`ThemeInfo`, 14 named
built-in presets matching spec section 17 exactly, the 5-slot
`TIME_THEME_SCHEDULE` from section 19), `main/storage/themes.ts` (SQLite
CRUD + one-time seed, following `main/storage/modes.ts`'s established
pattern), Themes IPC section in `main/ipc/handlers.ts` (CRUD + activate +
a `setInterval`-based time-based scheduler checked every 60s, cleaned up
on window close), `themes` namespace added to all three preload files,
`renderer/src/app/useThemesStore.ts` (Zustand store, mirrors
`useModesStore.ts`), a much-extended `useThemeSync.ts` (now computes base,
accent, secondary accent, surface opacity, border brightness, radius,
animation intensity, and font scale — previously just base + accent),
`ThemeBackgroundLayer.tsx` (fixed full-viewport layer behind the chrome
shell), `ThemeWheel.tsx` (radial picker, positions computed via
trigonometry, hover-preview, time-based-switching checkbox), and
`ThemeEditPopover.tsx` (Custom Theme Creator: color pickers, five
sliders, image upload via `FileReader`, JSON export/import via `Blob` +
temporary anchor / file input).

**Verification beyond typecheck/build:** launched the built app with
`--remote-debugging-port` and drove it over CDP. Confirmed: all 14 presets
seed exactly once with the correct names; activating "Cyber"
(`animationIntensity: 1.3`) persists `settings.themeId` and immediately
updates `--kairo-accent`, `--kairo-accent-secondary`, and
`--kairo-duration-fast` to `156ms` (120ms × 1.3 — a real computed value,
confirmed by checking the math, not just that *some* value changed);
creating a custom theme, setting `surfaceOpacity: 0.6` + `radius: 20`, and
activating it produces `--kairo-surface: rgba(18, 18, 24, 0.6)` (18,18,24
being the real dark-base surface hex converted to rgb) and
`--kairo-radius-md: 20px`; deleting the active custom theme resets
`settings.themeId` to `null`. Screenshot confirmed the Theme Wheel renders
all 14 gradient swatches in a circle, the "NONE" center state, and the
time-based-switching checkbox.

**Documentation updated to match:** PROJECT_STATE.md rewritten for Phase
7 (including an explicit "uncommitted work" section, since this session
ended before committing), TASKS.md (Phase 7 moved to "Completed, uncommitted"),
FEATURES.md and CHANGELOG.md (`[0.7.0] — Prism` entry), `package.json`
version bumped to `0.7.0`.

**End-of-session git state:** Phase 7 source + doc updates committed as
one commit. No remote exists; nothing was pushed.
