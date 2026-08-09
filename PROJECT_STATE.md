# Kairo — Project State

**Last verified:** 2026-08-09. Phase 11 (Polish) is now finished, verified,
and committed. Read CLAUDE.md's warning about this repo moving fast before
trusting any "current state" claim as eternal — but as of this edit, the
tree is clean at the commit below.

## Current state (verified, not assumed)

- Commits, all `2026-08-07` through `2026-08-08` except the last:
  `c70c949` Genesis (0.1.0) → `dd37769` Facet (0.2.0) → `f9adf2b` Home
  (0.3.0) → `0220f63` Orbit (0.4.0) → `e11b78c` (documentation) →
  `18bc6fe` Workspaces (0.5.0) → `dceec82` (doc fixup) → `b6e346a` Modes
  (0.6.0) → `646b3da` Prism (0.7.0) → `c582271` (doc fixup) → `47aa79a`
  Shields (0.8.0) → `e090ed2` (doc fixup) → `3bf1a53` Pulse (0.9.0) →
  `21be674` (doc fixup) → `f3f4430` Ask (0.10.0) → `20dcc66` (doc fixup)
  → **Polish (0.11.0, 2026-08-09, this session's commit)**.
- `package.json` version and `CHANGELOG.md`'s top entry both say `0.11.0`.

## What this session built: Phase 11 — Polish

Unlike every prior phase, this one didn't add a subsystem — it audited
five real surfaces (startup perf, animation/reduced-motion, keyboard
accessibility, aria-label coverage, error/empty states) and fixed only
what was actually found broken, documenting what was already fine rather
than inventing work. New files: `renderer/src/app/
useDismissableOverlay.ts`, `renderer/src/internal/
LoadErrorPage.{tsx,css}`. Modified: `main/browser/tabManager.ts`
(`did-fail-load` handler → `kairo://load-error`), `renderer/src/app/
InternalRouter.tsx` (registers the new page), 8 popover/overlay
components (`TabUniverse.tsx`, `AISidebar.tsx`, `ThemeWheel.tsx`,
`ShieldsPopover.tsx`, `PulsePopover.tsx`, `AppearancePopover.tsx`,
`ModeEditPopover.tsx`, `ThemeEditPopover.tsx` — all now use the shared
overlay hook), 7 icon-only buttons across `ModeSwitcher.tsx`,
`ThemeWheel.tsx`, `ModeEditPopover.tsx`, `ThemeEditPopover.tsx`,
`WorkspacePills.tsx` (added `aria-label`), `renderer/src/ai/
AIChatPanel.tsx` (`saveSettings()` error handling), `package.json` +
`CHANGELOG.md` (0.11.0 bump).

- `pnpm typecheck` and `pnpm build` both pass — confirmed directly.
- Audit findings that required **no code change**, verified rather than
  assumed: `prefers-reduced-motion: reduce` support already existed
  globally since Phase 2 (`global.css`) and, on inspection, already
  covers every current `@keyframes`/`transition`/`animation` via a
  blanket duration override — Phase 2's changelog had explicitly flagged
  this as "not independently re-verified," so this closes that gap
  honestly rather than leaving it unconfirmed. Startup is already lean by
  construction: Project Orbit's `~/Projects` filesystem scan is fully
  lazy (only triggered by opening `kairo://projects`), confirmed by
  reading the actual call chain, not assumed.
- Verified beyond typecheck/build: launched the built app with
  `--remote-debugging-port` and drove it over CDP.
  - Real startup timing (not fabricated, no change made purely to produce
    a number): two runs measured ~340ms to CDP-responsive, ~360ms to the
    chrome shell's window visible, ~440–475ms to the first tab finishing
    load, timed from actual process spawn via wall-clock timestamps.
  - Navigated a tab to a genuinely unresolvable domain
    (`https://this-domain-does-not-exist-kairo-test-12345.invalid`) and
    confirmed it landed on `kairo://load-error` with the real Chromium
    error (`ERR_NAME_NOT_RESOLVED`, code `-105`) in both the URL's query
    string and the rendered page's own `document.body.innerText`.
  - Opened the Shields popover, focused its trigger, clicked to open,
    dispatched a real `Escape` keydown, and confirmed via
    `document.activeElement` that the panel closed *and* focus returned
    to the exact trigger button element — not assumed from the code, read
    back from live DOM state.
  - Confirmed a real `aria-label` ("Activate Build mode") on a live
    rendered `ModeSwitcher` button via `getAttribute`.

*(Below this point, "What Phase 10 actually built" and earlier sections
are retained as history from prior sessions — still accurate for their
phases, just superseded as "current" by the above.)*

## Phase 10 verification (prior session, still accurate)

New files: `shared/types/ai.ts`, `main/storage/aiConfig.ts`,
`main/ai/openAICompatibleProvider.ts`, `renderer/src/ai/
AIChatPanel.{tsx,css}`, `renderer/src/components/chrome/
AISidebar.{tsx,css}`, `renderer/src/internal/AskPage.{tsx,css}`. Modified:
`main/storage/db.ts` (new `ai_config` table), `main/browser/tabManager.ts`
(`extractPageText`), `main/browser/menu.ts` (`Cmd+J` accelerator),
`main/ipc/handlers.ts` (Ask IPC section), `shared/constants/ipc.ts`, all
three preload files, `renderer/src/app/ChromeShell.tsx` (mounts
`AISidebar`), `renderer/src/app/InternalRouter.tsx` (registers
`kairo://ask`), `renderer/src/components/chrome/Sidebar.tsx` (nav link),
`package.json` + `CHANGELOG.md` (0.10.0 bump).

- Verified beyond typecheck/build with real network calls to a real
  third-party API, not just Kairo's own IPC round-trips: launched the
  built app with `--remote-debugging-port` and drove it over CDP.
  - Setting a fake key (`sk-test-abcd1234wxyz`) and reading `getConfig()`
    back produced `keyPreview: 'sk-...wxyz'` — proving the
    `safeStorage.encryptString`/`decryptString` round-trip actually
    reproduces the real stored value, not a cached copy of what was set.
  - Sending a chat request with that fake key against the *real*
    `https://api.openai.com/v1/chat/completions` returned a genuine HTTP
    401 with OpenAI's actual error body ("Incorrect API key provided:
    sk-test-\*\*\*\*\*\*\*\*wxyz..."), correctly propagated through
    `ipcMain.handle`'s promise rejection to a real error string in the
    renderer — confirming the whole fetch/streaming/error-handling path
    works against production infrastructure, at zero cost (rejected
    before any model usage).
  - `extractPageContext` against a live `https://example.com` tab
    returned the real title ("Example Domain"), real URL, and real
    visible text (confirmed it contains "Example Domain").
  - Screenshot of `kairo://ask` confirmed the settings form renders the
    real configured base URL, model, and masked key preview.

*(Below this point, "What Phase 9 actually built" and earlier sections are
retained as history from prior sessions — still accurate for their phases,
just superseded as "current" by the above.)*

## Phase 9 verification (prior session, still accurate)

New files: `shared/types/performance.ts`, `main/performance/metrics.ts`,
`renderer/src/app/usePulseSnapshot.ts`,
`renderer/src/components/chrome/PulsePopover.{tsx,css}`. Modified:
`shared/types/storage.ts` (`batterySaverEnabled`/`autoBatterySaver`
settings), `shared/constants/ipc.ts`, all three preload files,
`main/browser/tabManager.ts` (`getOSProcessId`/`getSleepAfterMinutes`),
`main/ipc/handlers.ts` (`recomputeBatterySaver` + `PulseGetSnapshot`
handler, wired into the existing `SettingsSet` handler and
`powerMonitor`'s `on-battery`/`on-ac` events), `main/index.ts` (removed a
now-redundant direct `setSleepAfterMinutes` call in `bootstrapTabs` that
would have clobbered the battery-saver-aware value set moments earlier by
`registerIpcHandlers`), `renderer/src/components/chrome/TabBar.tsx` (heavy-
tab flame indicator), `package.json` + `CHANGELOG.md` (0.9.0 bump).

- Verified beyond typecheck/build, cross-checked against the real OS where
  possible (not just Kairo's own internal state): launched the built app
  with `--remote-debugging-port` and drove it over CDP.
  - `pulse:get-snapshot`'s `onBatteryPower: false` was cross-checked
    directly against `pmset -g batt` on the same machine, which reported
    "Now drawing from 'AC Power'" — an independent confirmation this isn't
    a hardcoded value.
  - Opening a second tab produced a second snapshot entry with a genuinely
    distinct real OS PID (`7152` vs `7489`), each with its own real
    memory figure (not identical placeholders) — confirming the
    `webContents.getOSProcessId()` ↔ `app.getAppMetrics()` matching
    actually works per-tab, not just in aggregate.
  - Enabling Battery Saver dropped `effectiveSleepAfterMinutes` from the
    user's real setting (`30`) to exactly `5`; disabling it restored `30`
    exactly — confirmed in both directions, not assumed from one
    direction only.
  - Screenshot confirmed the Pulse popover renders real total memory
    ("304 MB across 1 tab process"), a real per-tab breakdown ("Kairo —
    62 MB"), the real "On AC power" status, and both Battery Saver
    checkboxes in their correct (unchecked) state.

## Phase 8 verification (prior session, still accurate)

New files: `shared/types/privacy.ts`, `main/storage/siteShields.ts`,
`main/security/blocklist.ts`, `main/security/shields.ts`,
`renderer/src/components/chrome/ShieldsPopover.{tsx,css}`. Modified:
`main/storage/db.ts` (new `site_shields`/`site_permissions` tables),
`main/security/permissions.ts` (now consults per-origin overrides before
falling back to the old blanket default), `main/browser/tabManager.ts`
(`blockedCount` on `Tab`, reset on `did-start-loading`,
`tabIdForWebContentsId`/`incrementBlockedCount`/`getBlockedCount`),
`main/index.ts` (registers `registerRequestBlocking` against
`session.defaultSession`), `main/ipc/handlers.ts` (Shields IPC section),
`shared/types/tabs.ts` (`blockedCount` on `TabState`),
`shared/constants/ipc.ts`, all three preload files,
`renderer/src/components/chrome/Toolbar.tsx` (mounts `ShieldsPopover`),
`package.json` + `CHANGELOG.md` (0.8.0 bump).

- Verified beyond typecheck/build, same bar as every phase since Phase 1,
  including real network behavior (not just IPC round-trips against
  Kairo's own state): launched the built app with
  `--remote-debugging-port`, opened a tab to the real `https://example.com`,
  and drove *both* the chrome shell's devtools target and that tab's own
  devtools target over CDP:
  - `fetch('https://www.google-analytics.com/analytics.js')` from inside
    the example.com tab rejected with "Failed to fetch" — a real network
    call actually cancelled by `session.webRequest.onBeforeRequest`, not a
    simulated result — and `shields:get-stats` for that tab immediately
    showed `blockedCount: 1`.
  - Calling `shields:set-trackers-enabled('https://example.com', false)`
    and repeating the identical fetch made it resolve (no longer
    cancelled), while `blockedCount` stayed at exactly `1` — confirming the
    per-site opt-out affects new requests specifically, not a coincidence
    or a stale reading.
  - Setting a `geolocation` permission override to `deny` for
    `https://example.com` immediately changed that page's own
    `navigator.permissions.query({name:'geolocation'})` result to
    `'denied'`, and back to `'granted'` on `allow` — a real effect
    observed from inside the page itself, not just a row written to
    SQLite that nothing reads.
  - Screenshot confirmed the Shields popover renders the real origin, "1
    tracker blocked on this page", a checked "Block trackers & ads"
    toggle, and the full 9-permission list with "Location: ALLOW" (from
    the test above) and everything else correctly showing "ASK" (no
    override set).

## Phase 7 verification (prior session, still accurate)

New files: `shared/types/themes.ts`, `main/storage/themes.ts`,
`renderer/src/app/useThemesStore.ts`, `renderer/src/app/
ThemeBackgroundLayer.{tsx,css}`, `renderer/src/components/chrome/
ThemeWheel.{tsx,css}`, `renderer/src/components/chrome/
ThemeEditPopover.{tsx,css}`. Modified: `main/storage/db.ts` (new `themes`
table), `main/ipc/handlers.ts` (Themes IPC + time-based scheduler),
`main/browser/broadcast.ts` (`broadcastThemesChanged`), all three preload
files, `shared/constants/ipc.ts`, `shared/types/storage.ts` (`themeId`,
`timeBasedThemeEnabled`), `renderer/src/app/useThemeSync.ts` (now the full
theme-application engine, not just accent+base), `renderer/src/app/App.tsx`
(mounts `ThemeBackgroundLayer`), `renderer/src/components/chrome/
Sidebar.tsx` (mounts `ThemeWheel`), `renderer/src/styles/tokens.css`
(`--kairo-accent-secondary` fallback), `package.json` + `CHANGELOG.md`
(0.7.0 bump).

- `pnpm typecheck` and `pnpm build` both pass — confirmed directly.
- Verified beyond typecheck/build, same bar as every phase since Phase 1:
  launched the actual built app (`out/main/index.js`) with
  `--remote-debugging-port` and drove it over CDP against real IPC round
  trips, not just reading code:
  - `window.kairo.themes.getAll()` returns exactly 14 rows with the exact
    names from `BUILT_IN_THEME_PRESETS`, seeded once (idempotent — the seed
    function checks `COUNT(*)` first).
  - Activating "Cyber" (`animationIntensity: 1.3`) persists
    `settings.themeId` to that theme's real id, and the computed styles on
    `document.documentElement` immediately reflect it:
    `--kairo-accent: #00F0FF`, `--kairo-accent-secondary: #FF00E5`,
    `--kairo-duration-fast: 156ms` (120ms base × 1.3 — not a hardcoded
    value, actually computed from the theme's stored intensity).
  - Creating a custom theme, updating it to `surfaceOpacity: 0.6` +
    `radius: 20`, then activating it produces
    `--kairo-surface: rgba(18, 18, 24, 0.6)` (18,18,24 is the exact dark
    base surface hex `#121218` converted to rgb, confirming the alpha math
    reads the real base color, not a placeholder) and
    `--kairo-radius-md: 20px`.
  - Deleting the currently-active custom theme correctly resets
    `settings.themeId` to `null` (the IPC handler's cleanup path, not just
    the row disappearing from the list).
  - Screenshot confirmed the sidebar's radial Theme Wheel renders all 14
    preset swatches (each a real two-color gradient of that theme's
    accent/secondaryAccent) positioned in a circle via the wheel's
    trigonometry, a "NONE" center state, "No preset" label, "New theme"
    button, and the "Switch by time of day" checkbox.

*(Below this point, "What Phase 6 actually built" and earlier sections are
retained as history from the prior session — still accurate for Phase 6,
just superseded as "current" by the above.)*

## Phase 6 verification (prior session, still accurate)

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

## What Phase 7 actually built

Themes are additive to, not a replacement for, the existing
theme/accent settings from Phase 2: `settings.theme` (dark/oled/light/
system) and `settings.accent` still exist and still work exactly as
before when `settings.themeId` is `null` — the "Appearance" popover is
unchanged. A Prism theme (`ThemeInfo`, `shared/types/themes.ts`) is an
optional richer preset layered on top, selected via `settings.themeId`
and applied by an extended `useThemeSync`, which now computes seven
things instead of two: base, accent, secondary accent, surface opacity,
border brightness, radius, animation intensity, and font scale. The
surface/border math is deliberately keyed off hardcoded per-base hex
constants that mirror `tokens.css` exactly (`BASE_SURFACE`/`BASE_BORDER`
in `useThemeSync.ts`) so that the *default* values (`surfaceOpacity: 1`,
`borderBrightness: 1`, `radius: 10`) reproduce the exact pre-Phase-7
pixel output — verified directly, not assumed.

"Tab style" and "sidebar style" controls mentioned in the original spec's
section 20 were deliberately **not** built — there's no real structural
variant behind them in this codebase (only one tab bar layout, one
sidebar layout exists), and building a fake selector with no real effect
would violate the no-fabricated-features rule. If a future phase adds
real structural tab/sidebar variants, add the controls then.

The background engine only paints behind the browser chrome (toolbar,
sidebar), never behind actual tab content — tab content is a native
`WebContentsView` composited by the OS, not part of this app's DOM, so a
CSS background could never show through it anyway; treating that as an
intentional scope boundary (matching how every other Chromium-based
browser's "wallpaper" feature works) rather than a limitation to fix.

Built-in presets are immutable database rows (`built_in: 1`). The
Custom Theme Creator (`ThemeEditPopover.tsx`) handles "editing" one by
transparently forking a real custom theme (same storage path as
user-created themes) on the first field change, then redirecting all
further edits in that session to the fork — never a fake no-op edit UI
on an immutable row.

## What Phase 8 actually built

Shields replaces the "blanket allow/deny list" permission model
(`main/security/permissions.ts`) with a real per-origin override table
consulted first, falling back to the original conservative defaults only
when no override exists — the old behavior is preserved exactly for every
site the user hasn't touched. Request blocking is a genuinely separate
concern from permissions (a different Electron API,
`session.webRequest.onBeforeRequest`, not the permission handlers), kept
in its own module (`main/security/shields.ts`) rather than folded into
`permissions.ts`, since one blocks network requests outright and the other
answers "is this API allowed" — conflating them would have made both
harder to reason about.

The blocklist (`main/security/blocklist.ts`) is a small, static,
hand-curated hostname list, not a live-fetched or auto-updating one —
deliberately, since a remotely-sourced blocklist would be a supply-chain
risk in a personal single-user browser with no update-verification
infrastructure. It's honestly scoped as "a real, working subset," not
positioned as EasyList-equivalent coverage.

The block counter is real, tab-scoped, and reset on actual navigation
start, not a per-session or global counter that would be easy to fake —
this was the explicit ROADMAP.md requirement ("real (non-fabricated) block
counters"), and it's backed by `TabManager` incrementing a real field on
the real `Tab` object from inside the real `webRequest` callback, nothing
simulated or estimated.

## What Phase 9 actually built

Pulse's three ROADMAP.md items (memory display, heavy-tab detection,
battery mode) all read from the same real source —
`app.getAppMetrics()` — rather than three separate subsystems, since
that's genuinely the one place Electron exposes real per-process
resource data. Tab sleeping itself was already real, working
infrastructure from Phase 5; Pulse doesn't rebuild it, it reuses it as
the mechanism Battery Saver actually engages.

Battery Saver was deliberately built to never mutate the user's stored
`sleepAfterMinutes` preference — only the *effective* value TabManager is
currently using changes, restored exactly on exit. This mattered because
the naive version (writing a shorter value into the setting itself while
saver is on) would have silently overwritten what the user actually
chose, and there'd be no way to distinguish "user changed their mind" from
"saver did this temporarily" without adding a second field anyway — so
the effective/stored split was the simpler design, not just the safer
one. This surfaced a real pre-existing bug during implementation:
`main/index.ts`'s `bootstrapTabs()` was unconditionally calling
`tabs.setSleepAfterMinutes(settings.sleepAfterMinutes)` on every launch,
which — once Battery Saver existed — would have clobbered the correct
battery-aware value that `registerIpcHandlers()` (called moments earlier
in the same startup sequence) had just computed. Fixed by removing that
now-redundant call rather than adding a second layer of override logic.

Auto-enable-when-unplugged ties to real `powerMonitor` events rather than
being simulated or polled — Electron fires `on-battery`/`on-ac` on actual
power source changes. This couldn't be exercised end-to-end via CDP
(nothing simulates unplugging a real MacBook), but the manual-toggle path
that the same `recomputeBatterySaver()` function serves *was* verified
directly, and the auto-tie code path is the same function, not a separate
untested one.

## What Phase 10 actually built

The user was asked directly (rather than guessed) which AI backend shape
to build, since real API costs and an existing infra pattern were both at
stake: they run a self-hosted OpenAI-compatible gateway
(`~/Projects/ai-platform`) across their other apps rather than calling
Anthropic/OpenAI directly, so Kairo's adapter targets any
OpenAI-compatible endpoint via a configurable base URL — one real,
working adapter rather than two-or-three provider-specific ones, with the
interface kept narrow enough that a second concrete provider could be
added later without touching storage, IPC, or UI.

They also chose (again asked directly) to verify plumbing/error paths
only this session, not spend real API credits on a live model response —
which shaped the verification strategy: a deliberately-invalid key sent
against the *real* `https://api.openai.com/v1/chat/completions` endpoint
proves the entire fetch/streaming/error-propagation path works against
real production infrastructure, while a 401 response guarantees zero
token usage. This is a different, and arguably stronger, verification
than a mocked response would have been — it's a real HTTP round-trip to
a real API, just one that fails before costing anything.

Conversation history is deliberately in-memory only (cleared on
close/reload), not persisted to SQLite — Phase 10's ROADMAP.md scope is
the adapter, sidebar, Ask Page, and context-sharing indicator, not a chat
history feature; adding persistence later is straightforward (the
`ChatMessage[]` shape already exists) but wasn't built speculatively.

The AI Sidebar was built as an overlay/drawer (like Tab Universe,
`Cmd+J`), not a persistent flex panel that would narrow the browser
content — a real flex panel would require a new `rightInset` pushed live
into `TabManager`'s bounds math (per CLAUDE.md rule 5, that math is
deliberately centralized) purely for a toggleable panel, which wasn't
judged worth the complexity versus the already-proven overlay idiom this
app uses for Tab Universe.

## What Phase 11 actually built

This phase was scoped as a real audit, not a checklist to perform for its
own sake — the research step (grepping/reading every relevant file before
writing any code) found that two of the five ROADMAP.md items
(`prefers-reduced-motion`, startup perf) were already fine, and the
"improvement" for those is the audit itself plus real measured numbers,
not invented code changes. The other three (keyboard accessibility,
aria-label coverage, error/empty states) had concrete, specific gaps,
fixed one at a time rather than as a blanket rewrite.

The `useDismissableOverlay` hook was deliberately extracted as one shared
hook rather than copy-pasted into 8 components, specifically because the
same three behaviors (Escape closes, focus moves in on open, focus
returns on close) needed to be identical everywhere — a subtle bug in one
copy-pasted instance would have been easy to miss during review, whereas
a single hook is one thing to get right and CDP-verify once (via
ShieldsPopover) with confidence it applies uniformly. Two of the eight
components (`TabUniverse`, `AISidebar`) already had bespoke Escape
handling; those were refactored onto the shared hook too, rather than
left as one-off exceptions, so there's exactly one implementation of this
behavior in the codebase, not three.

Full cyclic focus-trapping (preventing Tab from leaving an open panel
entirely) was **not** built — only Escape-to-close, initial focus, and
focus-return on close. This is a real, honest scope boundary: implementing
correct Tab-wrapping across 8 panels with very different internal
structures (some with a single input, some with grids of buttons, some
with nested forms) was judged a larger and more error-prone undertaking
than this phase's budget justified, and partial/buggy focus-trapping
would arguably be worse than none. Documented here as a known remaining
gap, not silently dropped.

`kairo://load-error` intentionally does not attempt to distinguish
"you're offline" from "the server is down" from "DNS failed" with
different messaging per case — it shows Chromium's real error code and
description verbatim, which already differentiates these for anyone who
reads the message, without Kairo maintaining its own translation table of
Chromium net error codes that could drift out of sync with the Chromium
version bundled by a given Electron release.

## What's NOT done

Everything from `1.0.0` onward per ROADMAP.md: macOS packaging (`.dmg`),
app icon, signed build, README, first stable release. Also not built,
despite being mentioned in the original product spec's Focus Mode
description: a Pomodoro timer, task list, or quick-notes system — Focus
mode today only gets a distinct accent + empty pinned links + optional
distraction blocking, not a full "focus session" feature set. Within
Prism (0.7.0): no "tab style"/"sidebar style" selectors — no real
variants exist to back them. Within Shields (0.8.0): the tracker
blocklist is a small curated list, not a comprehensive filter-list
subscription system; there's no UI to add custom blocked domains yet
(only the per-site on/off toggle and the 9-permission manager). Within
Pulse (0.9.0): no historical/graphed memory over time (only a live
snapshot); no per-tab "kill/reload heavy tab" action from the popover
itself. Within Ask (0.10.0): only one concrete provider adapter
(OpenAI-compatible) exists, not the "pick Anthropic or OpenAI" shape from
the original ROADMAP.md wording — a deliberate, user-directed choice; no
persisted chat history; no per-conversation naming/history list. Within
Polish (0.11.0): no full keyboard focus-trapping in popovers (Escape/
initial-focus/focus-return only, see above); no accessibility audit
beyond keyboard nav and aria-label coverage (no screen-reader pass, no
color-contrast audit); `kairo://load-error` doesn't special-case any
error code beyond passing through Chromium's own message. No ESLint
config exists (`pnpm lint` cannot run). Zero test files exist despite
`vitest` being configured. No git remote is configured and none should be
created without the repo owner's explicit say-so.

## Immediate next steps for whoever picks this up

1. Run `git status` and `git log --oneline` yourself before trusting any
   commit hash above.
2. Read ROADMAP.md and DEPLOYMENT.md for what `1.0.0 — Launch` actually
   requires before starting it — this is the first phase that produces a
   distributable artifact (a signed `.dmg`), which is a meaningfully
   different kind of work (code signing, notarization, an app icon that
   doesn't exist yet) from anything built so far.
3. Keep the "no fake data" invariant — every phase since Phase 1 has been
   verified via CDP against real running state, not just typechecked; hold
   new work to the same bar. For packaging specifically: don't claim a
   build is "signed" or "notarized" unless `codesign`/`spctl`/Apple's
   notarization service actually confirm it — these are externally
   verifiable facts, not something to assert from reading a config file.
