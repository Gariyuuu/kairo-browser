# Kairo — Tasks

Status legend: DONE (committed, verified working) / IN PROGRESS (uncommitted,
partially working) / NOT STARTED (roadmap only, no code).

See PROJECT_STATE.md for the live, timestamped snapshot of the uncommitted
work described here — that file is the source of truth for exact current
state; this file is the durable phase-tracking view.

## Current task

**T-001 — idle, no active task queued.** [Verified 2026-08-17] All
ROADMAP.md phases (0.1.0 through 1.4.2) are complete and committed. The
most recent commit, `515045c` (2026-08-13, "regenerate app icon and add
icon generation script"), is a build-asset change (new `build/
generate_icon.py`, refreshed `.icns`/`icon_source.png`) — not a feature,
no version bump, and it postdates the last full documentation pass
(2026-08-10) so it wasn't previously recorded here or in CHANGELOG.md.
There is no in-progress work and the tree is clean. Next session should
ask the repo owner what they want next rather than inventing scope — see
"Also outstanding" below and PROJECT_STATE.md's "What's NOT done" for the
honest list of known gaps.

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
- **Phase 6 — Modes (0.6.0, commit `b6e346a`) — DONE.** Build/Focus/
  Markets/Anime/Drama/Gaming/Chill presets plus user-created Custom modes,
  each a thin layer over Phase 5 Workspaces (bound 1:1, workspace created
  lazily on first activation, "active mode" derived rather than separately
  tracked so it can't desync). Activating a mode switches workspace and
  applies its accent. Mode editing: rename/icon/accent/pinned sidebar
  links/distraction blocking. Distraction blocking (off by default,
  per-mode domain blocklist) enforced at all three navigation-initiating
  call sites, not just `will-navigate` — redirects to a real
  `kairo://blocked` page with a single honest disable-and-continue action.
  Verified via CDP: preset seeding, lazy workspace binding on activation,
  accent application, and the full block → blocked-page → disable →
  continue round-trip all confirmed against real state — see
  PROJECT_STATE.md and CHANGELOG.md.
- **Phase 7 — Prism (0.7.0) — DONE.** 14 named built-in theme
  presets plus user-created custom themes, stored in a new `themes` SQLite
  table, selected via `settings.themeId` (additive to, not replacing,
  Phase 2's `theme`/`accent` settings — those still work standalone when
  `themeId` is `null`). Each theme is a real bundle: base, accent +
  secondary accent, surface opacity, border brightness, radius, animation
  intensity, font scale, and an optional background (accent-derived
  gradient or uploaded image with blur/brightness/contrast/saturation/
  overlay), all computed into live CSS custom properties by an extended
  `useThemeSync`. Radial Theme Wheel picker in the sidebar with local
  hover-preview (never a global broadcast on hover). Custom Theme Creator
  forks a real independent theme on first edit to a built-in (never a fake
  no-op edit on an immutable row), with JSON export/import. Time-based
  auto-switching (5-slot daily schedule), off by default, checked every
  minute in the main process. Verified via CDP: preset seeding, live
  activation reflected in computed CSS vars (including a scaled animation
  duration, not a hardcoded one), custom theme creation/update/activation
  producing the exact expected computed surface color and radius, and
  delete-active-theme correctly resetting `settings.themeId` — see
  PROJECT_STATE.md and CHANGELOG.md.
- **Phase 8 — Shields (0.8.0) — DONE.** Real tracker/ad request blocking
  via `session.webRequest.onBeforeRequest` against a curated static
  hostname list, global to the one shared session, never blocking
  `mainFrame` requests. Replaced the blanket allow/deny permission model
  with real per-origin overrides (`site_permissions` table) consulted
  before the old defaults — covers camera/mic, location, notifications,
  MIDI, HID, serial, USB, Bluetooth, screen sharing. Real per-tab block
  counter (not fabricated): a field on the actual `Tab`, incremented by the
  actual blocked request, reset on real navigation start. Per-site Shields
  toggle checked against the requesting page's origin. Shields popover in
  the toolbar shows the live counter, toggle, and permission list.
  Verified via CDP with real network calls: a `google-analytics.com` fetch
  from a live `https://example.com` tab was actually rejected
  (`Failed to fetch`) and the counter incremented to 1; disabling
  protection for that origin let the identical fetch resolve while the
  counter stayed at 1; a `geolocation` permission override immediately
  changed that page's own `navigator.permissions.query()` result in both
  directions — see PROJECT_STATE.md and CHANGELOG.md.
- **Phase 9 — Pulse (0.9.0) — DONE.** Real per-tab memory/CPU display via
  `app.getAppMetrics()` matched to tabs by `webContents.getOSProcessId()`
  — a sleeping tab correctly shows no number (null, not a fake zero), since
  it has no process. Heavy-tab detection (>150MB or >20% CPU, both real
  measured values) surfaces as a flame indicator in the tab strip and the
  new Pulse popover. Battery Saver forces Phase 5's real tab-sleeping to a
  5-minute timeout without ever overwriting the user's own
  `sleepAfterMinutes` preference — restored exactly on exit. An
  auto-enable-when-unplugged mode ties to real `powerMonitor` events.
  Fixed a real latent bug found during implementation: `main/index.ts`'s
  `bootstrapTabs()` was unconditionally re-setting the sleep timeout on
  every launch, which would have silently clobbered Battery Saver's
  correct value. Verified via CDP, cross-checked against the real OS:
  `onBatteryPower` matched `pmset -g batt`'s actual state exactly; two
  tabs produced two genuinely distinct real OS PIDs with distinct real
  memory figures; Battery Saver on/off produced the exact expected
  effective sleep timeout in both directions — see PROJECT_STATE.md and
  CHANGELOG.md.
- **Phase 10 — Ask (0.10.0) — DONE.** One provider-agnostic AI adapter
  (OpenAI-compatible `/chat/completions`, base URL configurable — matches
  the user's own self-hosted gateway pattern used across their other
  apps, chosen after asking directly rather than guessing). Real streamed
  responses via SSE, real `safeStorage`-encrypted API key at rest (never
  returned to the renderer, only a masked preview). AI Sidebar (`Cmd+J`,
  same overlay pattern as Tab Universe) and a standalone `kairo://ask`
  page, sharing one `AIChatPanel` component. Explicit opt-in per-message
  context sharing — a checkbox showing the real page title before
  anything is sent, backed by real `document.body.innerText` extraction.
  Verified via CDP with real network calls to the real OpenAI API (not
  mocked): an invalid key produced a genuine HTTP 401 with OpenAI's actual
  error body, confirming the full fetch/streaming/error path works
  end-to-end at zero cost; a `safeStorage` encrypt/decrypt round-trip was
  confirmed by matching the real key's suffix in the returned preview;
  page-context extraction returned real title/URL/text from a live tab —
  see PROJECT_STATE.md and CHANGELOG.md.
- **Phase 11 — Polish (0.11.0) — DONE.** An audit phase, not a new
  subsystem: researched all five ROADMAP.md items first, then fixed only
  what was actually broken. Two items needed no code change (verified,
  not assumed): `prefers-reduced-motion` support already existed globally
  since Phase 2 and already covers every current animation; Project
  Orbit's `~/Projects` scan is already fully lazy, so there was no
  startup-perf lever to pull — real startup timing was measured anyway
  (~340ms CDP-responsive, ~440–475ms first tab loaded). The other three
  got real fixes: a shared `useDismissableOverlay` hook now gives all 8
  popovers/overlays Escape-to-close, initial focus, and focus-return on
  close (6 of 8 previously had no Escape handling at all, and none
  returned focus); 7 icon-only buttons that had no accessible name got
  real `aria-label`s; a real `did-fail-load` handler now routes network
  failures to a new `kairo://load-error` page showing Chromium's actual
  error code/description with Retry, replacing the default Chromium
  interstitial; a real unhandled-promise gap in `AIChatPanel.saveSettings`
  was fixed. Verified via CDP: a genuinely unresolvable domain produced
  `ERR_NAME_NOT_RESOLVED` (-105) and landed on the new error page with
  that exact code; pressing Escape on an open Shields popover closed it
  and returned focus to the trigger button, confirmed via
  `document.activeElement` — see PROJECT_STATE.md and CHANGELOG.md.
- **Phase 12 — Launch (1.0.0) — DONE, with one documented exception.**
  A real, generated app icon (`build/icon.icns`, Pillow + `iconutil`, not
  a stock asset). A real `electron-builder` config added to
  `package.json`. `pnpm dist:mac` verified end to end: produces a real
  `.dmg` that mounts cleanly (`hdiutil attach`, checksums verified) and a
  real `.app` that was launched directly and driven over CDP, confirming
  `better-sqlite3`'s native module genuinely loads from inside the
  packaged asar (settings, all 14 seeded themes, and tab creation worked
  against the packaged build). README.md and DEPLOYMENT.md rewritten to
  match verified reality. **Exception:** real code signing was not
  achievable — `security find-identity -v -p codesigning` reports zero
  identities on this machine, so the build is ad-hoc signed only
  (`codesign -dv` confirms `Signature=adhoc`, `TeamIdentifier=not set`)
  and not notarized. This was surfaced to the user directly rather than
  faked or silently skipped; they confirmed proceeding with a real,
  honestly-labeled unsigned build — see PROJECT_STATE.md, DEPLOYMENT.md,
  and CHANGELOG.md.
- **1.1.0 — Hardening — DONE.** Post-ROADMAP.md work: the user asked to
  keep going and "finish everything," so the documented gaps from Phase
  12 were triaged into infrastructure fixes (done), real feature
  completions (done for the three highest-value ones), and deliberately-
  skipped scope (stated, not silently dropped). A real ESLint config —
  `pnpm lint` now runs and passes (9 real errors fixed first). A real
  vitest suite — `pnpm test` now runs 18 real tests covering the
  navigation protocol allowlist, tracker-domain matching, and the
  `~/Projects` path-traversal guard (the last against the real
  filesystem). `windowManager.ts`'s macOS-only `titleBarStyle` is now
  platform-gated. Pulse popover gained real per-tab Reload/Close actions
  on heavy tabs. Ask conversations now persist to SQLite with a real
  history list. Shields gained a real user-managed custom-blocked-domains
  list on top of the curated one. Verified via CDP with a real network
  call (adding `wikipedia.org` to the custom blocklist actually changed a
  live `fetch()` from resolving to rejecting and back) and a real SQLite
  round-trip for conversation persistence — see PROJECT_STATE.md and
  CHANGELOG.md.
- **1.2.0 — Accessibility — DONE.** Asked the user which remaining
  optional item to pursue, since real code signing (no credential) and
  real Windows/Linux support (no platform to test on) weren't achievable
  here — they confirmed the accessibility pass. Real WCAG contrast fixes
  computed via the actual relative-luminance formula: light theme's
  `--kairo-text-faint` was measurably failing (2.4-2.9:1, below even the
  3:1 UI-component floor) and now matches dark/oled's bar; light theme's
  `--kairo-accent-text` was under full AA (3.75-4.41:1) and now clears
  4.5:1 on every surface. `AIChatPanel`'s message transcript got
  `role="log"` plus a one-shot-per-completed-response live region
  (deliberately not per streamed chunk — a known anti-pattern). The AI
  settings form's three inputs gained real `<label htmlFor>` associations
  — previously a bare `<p>` with no programmatic link, so they had no
  accessible name at all. Verified via CDP's `Accessibility` domain
  against a live `kairo://ask` page — the real Chromium accessibility
  tree, not just the JSX — confirming the `log`/`status` roles and the
  three inputs' accessible names all register correctly. See
  PROJECT_STATE.md and CHANGELOG.md.
- **App install + 1.2.1 + 1.3.0 — DONE.** The user asked for Kairo to be a
  real, always-launchable Mac app. Installed the built app to
  `/Applications/Kairo.app` and set up a hand-authored Automator Quick
  Action (`~/Library/Services/Open Kairo.workflow`) so the user can bind a
  real keyboard shortcut in System Settings (the one step macOS requires be
  manual). From actually using the installed app, the user reported real
  lag on the Projects page — root-caused to `main/projects/git.ts` running
  5 synchronous `execFileSync` git subprocesses per project directly on the
  main process, freezing the whole app with 51 real projects. Fixed (1.2.1)
  by converting to async `execFile`, cutting to 3 calls per project, and
  running all projects concurrently — measured 447ms for a full fresh scan
  of all 51 real projects, non-blocking, down from a multi-second freeze.
  The user also reported an AI-settings "add button"/"can't add my model"
  bug; reproduced their exact described steps via real UI clicks against a
  live instance for both the AI settings Save button and Shields' Add
  Domain button, and both worked correctly — could not reproduce, asked
  the user for more specifics rather than guessing. Separately, the user
  asked for a tutorial and more Opera-like backgrounds (1.3.0): added a
  real 8-step spotlight `OnboardingTour` targeting real chrome elements via
  `data-tour` attributes (auto-triggers once via a new `hasSeenOnboarding`
  setting, replayable from the Appearance popover), and made Prism
  backgrounds actually visible by default — a new background now nudges
  `surfaceOpacity` to `0.82` (only if untouched) and toolbar/sidebar gained
  a real `backdrop-filter: blur(20px)` whenever a background is active.
  Verified via CDP against a live instance, including a real click on the
  gradient chip confirming `surfaceOpacity` and `backdrop-filter` both
  change as designed. See PROJECT_STATE.md and CHANGELOG.md.
- **1.3.1 — Fix tour dark-theme readability — DONE.** Immediately after
  1.3.0 was reinstalled, the user hit a real bug live: the tour's dim
  scrim (`rgba(0,0,0,0.72)`) stacked on the dark theme's own near-black
  background crushed the whole screen to near-total black, and the tour
  card used the translucent `--kairo-surface-glass` token instead of the
  solid `--kairo-surface-raised` every other real popover uses — together
  making the sidebar read as "greyed out" and the tutorial as "not
  showing up" even though nothing had crashed. Root-caused via a real CDP
  screenshot against the user's actual profile (DOM/computed-style
  inspection alone looked fine). Fixed by lowering the scrim to
  `rgba(0,0,0,0.5)` and switching the card to `--kairo-surface-raised`.
  See PROJECT_STATE.md and CHANGELOG.md.
- **1.3.2 — Fix overlays hidden behind tabs — DONE.** Immediately after
  1.3.1, the user's exact follow-up report ("shows a tutorial and it
  closes" on Ctrl+W) pointed to the real underlying cause: a tab's
  `WebContentsView` is a separate native layer stacked on top of the
  chrome's own DOM, so full-viewport chrome overlays (the tour,
  `TabUniverse`, `AISidebar` — all three share the same architecture) were
  rendering correctly but invisibly underneath whatever tab was active.
  Closing the last tab briefly reveals the hidden overlay before a
  replacement tab re-covers it. Fixed via a new
  `TabManager.setOverlayVisible()` that detaches/reattaches the active tab
  view while such an overlay is open, wired into all three components.
  Verified via CDP mechanism/DOM checks (no errors, correct persistence
  across a real relaunch); real OS-level screenshot verification in this
  session's sandbox proved unreliable and is explicitly flagged as
  unresolved — user confirmation on their own machine is the real
  verification here. See PROJECT_STATE.md and CHANGELOG.md.
- **1.3.3 — Fix tutorial re-trigger loop and Theme wheel overflow — DONE.**
  Two more real reports right after 1.3.2: the tour reappearing on every
  relaunch instead of once, and "themes are like out of the page running."
  Root cause #1: `hasSeenOnboarding` was only written on a successful
  Skip/Done click — if that click never landed (e.g. via the 1.3.2 bug),
  it never got set, so the tour looped forever. Now marked seen the
  instant the tour triggers, not on dismiss; also set directly on the
  user's live `kairo.db` as immediate relief. Root cause #2: the Theme
  wheel popover always opened upward at a fixed offset with no viewport
  awareness, and at ~343px tall (the tallest of the app's three
  sidebar-anchored popovers) was the first to actually overflow past the
  top of the window. Added real measurement-based positioning (open
  upward/downward/clamp-with-scroll, whichever fits) via a
  `useLayoutEffect` in `ThemeWheel.tsx`. Verified via direct CDP DOM/layout
  inspection and `Emulation.setDeviceMetricsOverride` (not screenshots,
  which proved unreliable in this session's sandbox — see PROJECT_STATE.md).
  See PROJECT_STATE.md and CHANGELOG.md.
- **1.3.4 — Fix Theme wheel resize-while-open case — DONE.** The user
  confirmed 1.3.3's tutorial fix worked but the Theme wheel "still kinda
  does" run off the page, "sometimes" — narrowed via a follow-up question
  to the same popover, just intermittent. Root cause: the 1.3.3 fix only
  measured available space once, on open — resizing the window (or
  anything else moving the trigger) while the panel stayed open never
  recomputed it. Added a `resize` listener for the panel's open lifetime,
  plus clamped the space math to a minimum of `0` and skipped the scroll
  clamp when the panel already fits cleanly. Verified via CDP: shrunk the
  window with `Emulation.setDeviceMetricsOverride` and a dispatched
  `resize` event *while the panel was still open*, confirming it now
  recomputes and stays within bounds in both states. See PROJECT_STATE.md
  and CHANGELOG.md.
- **1.3.5 — Fix real root cause of Theme wheel overflow — DONE.** The user
  said 1.3.4 "still does" it and suggested making the popover draggable.
  Instead of building drag-to-reposition, re-investigated why two
  measurement-based fixes both kept intermittently failing and found the
  actual cause: `.kairo-sidebar` has `backdrop-filter` (1.3.0), and per
  the CSS spec that makes it the *containing block* for `position: fixed`
  descendants — the Theme wheel's overlay, nested inside the sidebar, was
  never being measured against the real window; the browser was
  positioning it relative to the sidebar's own ~220px box the whole time.
  Fixed by rendering `ThemeWheel`'s overlay via `createPortal(...,
  document.body)`, escaping the sidebar's DOM subtree — plus two sibling
  popovers with the identical latent defect (`ThemeEditPopover`,
  `ModeEditPopover`, both also fixed-position and sidebar-nested, never
  previously reported broken but structurally identical). This let the
  1.3.3/1.3.4 measurement logic be deleted entirely. Verified via CDP by
  checking the panel's real `x`/`y` exactly match true viewport centering
  at multiple window sizes, not just "does it fit." See PROJECT_STATE.md
  and CHANGELOG.md.
- **1.3.6 — Fix Theme wheel hidden behind active tab — DONE.** A
  self-inflicted regression from 1.3.5: centering the three popovers via
  a portal fixed the sidebar containing-block bug but made them newly
  subject to the *other* overlay defect this app already has a fix for —
  a tab's `WebContentsView` sits on top of the chrome's own DOM within
  the content region (fixed for `OnboardingTour`/`TabUniverse`/
  `AISidebar` in 1.3.2). These three popovers used to stay confined to
  the sidebar's own bounds, outside the tab's content area, so they were
  never affected until 1.3.5 centered them. Reported by the user as
  "themes dont work again the tab is greyed out." Fixed by wiring
  `window.kairo.tabs.setOverlayVisible()` into all three, matching the
  existing three call sites — with the two prop-object-keyed components
  (`ThemeEditPopover`, `ModeEditPopover`) depending on `!!theme`/`!!mode`
  rather than the object reference itself, since every field edit
  produces a new reference that would otherwise over-increment
  `TabManager`'s overlay depth counter. Verified via CDP with a real tab
  actively navigated to `https://example.com`. See PROJECT_STATE.md and
  CHANGELOG.md.
- **1.4.0 — Ask configured + real sounds — DONE.** One bundled user
  request covering four things. (1) The long-standing "add button"/"can't
  add my model" report, unresolved across several earlier sessions,
  finally closed — configured the user's real self-hosted gateway
  (`api.gariyuuu.com`, model `Yuu no Sekai`, verified live) three ways
  (direct API, the real Save button, a real sent message with a real
  reply) to be thorough; the code was never broken, there was simply
  never a working credential to test with. Added a scoped
  `reasoning: { enabled: false }` flag for that gateway only (fixed
  ~12.6s of latency from its default thinking mode) without affecting
  other providers. (2) Custom background images were already a real,
  working feature — re-verified, no code change needed. (3) Real
  synthesized UI sounds (Web Audio API, no bundled files) for tab open/
  close, AI reply, and mode switch, gated by a new `soundsEnabled`
  setting with an Appearance popover toggle. (4) "Optimize modes more"
  was too open-ended to fully act on — gave mode switching a distinct
  sound as one concrete piece, flagged the rest for clarification rather
  than guessed. See PROJECT_STATE.md and CHANGELOG.md.
- **1.4.1 — PNG background presets — DONE.** Follow-up to 1.4.0: "add png
  backgrounds," plus a genuine question about what modes actually do,
  answered directly from the real `modes:activate` handler rather than
  guessed (search engine untouched; workspace/accent/pinned-links/
  blocking all change — see FEATURES.md's Modes section). Generated 6 real
  PNG wallpapers with Python/Pillow (blurred gradient blobs, no fabricated
  external art), embedded as base64 in `shared/types/builtinBackgrounds.ts`,
  added a preset picker to `ThemeEditPopover`'s Image section reusing the
  existing `background.imageDataUrl` field/rendering path — no new
  storage or rendering logic. Verified via CDP that a real preset click
  persists real PNG data and activating that theme applies the real
  background. Also cleaned up a leftover blank test theme this session's
  own earlier testing had left in the user's real profile. See
  PROJECT_STATE.md and CHANGELOG.md.
- **1.4.2 — Fix Shields per-request DB query + session cleanup — DONE.**
  The user reported "regular websites" loading slowly and asked to delete
  all test tabs. Cleaned up this session's own leftover artifacts from
  the real profile (4 stray tabs, one test AI conversation, two test
  history entries — each confirmed by exact content/timing match, real
  user data left untouched). Then found the actual performance bug:
  `Shields`' `onBeforeRequest` filter runs on every sub-resource request
  of every page (50-300+ for a real site), and fell through to a
  **synchronous SQLite query on every single one** whenever the curated
  tracker list missed — the common case. This explains why internal
  `kairo://` pages and a trivial `example.com` test both measured fast
  earlier, while real resource-heavy sites (what the user actually meant)
  would have been genuinely slow. Fixed by caching the custom blocked
  domain list in memory, invalidated only on real add/remove. Verified
  via CDP: a real Wikipedia article (23+ real sub-resources) loaded in
  147ms with the fix, and cache invalidation still works correctly. See
  PROJECT_STATE.md and CHANGELOG.md.

## Roadmap status

Every phase in ROADMAP.md's original 0.1.0 → 1.0.0 list is complete;
1.1.0 closed the infrastructure gaps plus three feature boundaries; 1.2.0
closed the color-contrast/screen-reader gaps that were verifiable in this
environment. Remaining work is the code-signing gap (needs a real Apple
Developer credential), full popover focus-trapping (deliberately not
built, see PROJECT_STATE.md), a full screen-reader pass beyond the AI
chat/settings surfaces fixed in 1.2.0, and the smaller scope boundaries
documented within each phase's own entry (Prism's tab/sidebar style
selectors, Shields' still-curated-not-comprehensive blocklist, Pulse's
lack of historical memory graphs, Ask's single provider adapter) — see
PROJECT_STATE.md's "What's NOT done" for the consolidated list.

## Also outstanding (not phase work, but real gaps)

- 1.3.2's overlay-visibility fix (chrome overlays hidden behind the active
  tab) has still not been directly confirmed — 1.3.3's separate fix to
  `hasSeenOnboarding` (marking it seen on trigger rather than on dismiss)
  means the tutorial no longer looping doesn't by itself prove the
  occlusion fix works, since the tour now stops re-appearing either way.
  This session's `screencapture` output proved unreliable for visual
  checks (see PROJECT_STATE.md's 1.3.2 section), so it was verified via
  CDP DOM/mechanism inspection only. The Theme wheel overflow fix, by
  contrast, the user directly tested twice — confirming 1.3.3 helped but
  didn't fully fix it (an unhandled resize-while-open case), then 1.3.4
  addressed that specific gap; whether 1.3.4 is now fully solved is still
  pending the user's next real-world check.
- The "add button"/"can't add my model" bug report is now resolved
  (1.4.0) — the AI settings/Save/send flow was verified working
  end-to-end with the user's real working credentials for the first time.
- "Optimize the different modes more" (part of the 1.4.0 request) is only
  partially addressed — mode switching got a distinct sound, but the rest
  of what "optimize" means is still unclear and was explicitly not
  guessed at further. Ask the user what specifically they want here.
- [Outdated, corrected 2026-08-17] Earlier notes here and elsewhere said
  no git remote existed. `git remote -v` now shows `origin` set to
  `https://github.com/Gariyuuu/kairo-browser.git`, and `origin/main` is
  at the same commit as local `main` (`515045c`) — the repo has since
  been pushed. No CI/Actions workflow exists (`.github/workflows/` is
  absent).
- Screen-reader/contrast coverage is real but partial (1.2.0 covered the
  AI chat panel and its settings form specifically) — Sidebar, TabBar,
  ProjectOrbitPage, and others haven't been run through the same
  CDP-`Accessibility.getFullAXTree` verification.
- User-selected accent colors (presets, Prism themes, custom picker) are
  not automatically contrast-corrected — only Kairo's own default
  `--kairo-accent-text` derivation was hardened in 1.2.0.
- No Windows/Linux support in practice — the `titleBarStyle` crash risk
  is guarded (1.1.0), but the custom chrome itself has never been built
  or tested for those platforms.
