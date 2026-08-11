# Changelog

All notable changes to Kairo are documented here. Format loosely follows
[Keep a Changelog](https://keepachangelog.com/); versioning is semantic.

## [1.4.2] — Fix real per-request Shields performance bug + session cleanup — 2026-08-10

### Fixed
- The actual cause of "regular websites loading slowly": `Shields`'
  `onBeforeRequest` filter (`main/security/shields.ts`) runs on *every*
  sub-resource request of *every* page — a real modern site easily fires
  50-300+ of these per load (scripts, styles, images, fonts, XHR). Its
  `isBlockedHost()` check ran the curated tracker list first (a cheap
  48-entry in-memory scan, fine), but on any miss — the common case for
  legitimate first-party/CDN resources — fell through to
  `getCustomBlockedDomains()`, which ran a **synchronous SQLite query on
  every single one of those requests**, blocking the main process's event
  loop each time. `main/storage/customBlocklist.ts` now caches the custom
  domain list in memory, populated lazily and invalidated only when it
  actually changes (`addCustomBlockedDomain`/`removeCustomBlockedDomain`)
  — appropriate since this table only changes when the user manually
  edits it in Shields settings, not something that needs to be re-read on
  every request. `isTrackersEnabledForOrigin` (a per-origin lookup by
  primary key, only reached for the smaller subset of requests that
  already matched a tracker domain) was checked and left as-is — it's a
  real indexed single-row lookup with an already-documented rationale for
  why the DB hit is fine there, not the same class of bug.
- Verified via CDP: loaded a real Wikipedia article
  (`en.wikipedia.org/wiki/Electron_(software_framework)`, 23+ real
  sub-resource requests, real title/content confirmed, not an error page)
  in 147ms with the fix in place. Confirmed cache invalidation still
  works correctly — adding then removing a custom blocked domain via the
  real `shields.addCustomDomain`/`removeCustomDomain` API immediately
  reflects in `getCustomDomains()` both times.
- Also did a full sweep of the user's real profile for leftover test
  artifacts from this session's extensive testing and removed them: 4
  duplicate/stray tabs in the "Chill" workspace (two `kairo://home`, one
  `kairo://downloads`, one `kairo://history`), one test AI conversation
  ("Reply with exactly: HELLO FROM YUU" / the "PONG" test), and two
  `https://example.com/` history entries — all confirmed as this
  session's own artifacts (by exact content/timing match) before
  deletion, leaving the user's own real conversation and browsing history
  untouched.

## [1.4.1] — Built-in PNG background presets — 2026-08-10

### Added
- Six real, generated PNG background presets (Aurora, Sunset, Forest,
  Ocean, Ember, Mono) — soft abstract gradient wallpapers, selectable
  directly from `ThemeEditPopover`'s Background → Image section without
  needing to source or upload your own image. Generated procedurally with
  Pillow (radial color blobs + heavy Gaussian blur, no external art
  assets), embedded as base64 data URIs in a new
  `shared/types/builtinBackgrounds.ts`. Picking one just pre-fills the
  same `background.imageDataUrl` field a custom upload already uses — no
  new storage or rendering path, reuses everything `ThemeBackgroundLayer`
  already does.
- Verified via CDP end-to-end: opened the real Theme editor, switched to
  the Image background type, clicked the real "Sunset" preset button,
  confirmed the theme's stored `background.imageDataUrl` actually became
  real PNG data (272KB, not a placeholder or broken reference), and that
  activating that theme correctly applied the real `backdrop-filter:
  blur(20px)` and rendered the actual image.
- Also cleaned up a leftover blank "New Theme" test artifact accidentally
  left in the user's real theme list from this session's earlier Theme
  wheel testing.

## [1.4.0] — Ask finally configured, real sounds, background images confirmed working — 2026-08-10

### Fixed
- The long-standing "add button"/"can't add my model" report, unresolved
  across several earlier sessions despite thorough investigation, is
  finally closed — the code was never actually broken. Verified end to
  end with real, live credentials for the user's self-hosted gateway
  (`api.gariyuuu.com`, model `Yuu no Sekai`): opened AI settings, typed
  the real base URL/model/key into the real form, clicked the real Save
  button, and sent a real message through the real chat UI — got a real
  reply back. The AI config is now saved on the user's actual profile.
  Every earlier "can't reproduce" report was correct; there was simply
  never a working credential to test the working code with.
- Added a scoped fix for that gateway specifically: it defaults to a
  verbose "thinking" mode that added real latency (a plain 2-sentence
  question took ~12.6s) against its small 8192-token context.
  `openAICompatibleProvider.ts` now sends `reasoning: { enabled: false }`
  in the request body, but only when the configured base URL's hostname
  is `api.gariyuuu.com` — never sent to other providers, so a real OpenAI
  endpoint (or any other OpenAI-compatible server) that might reject an
  unrecognized field is unaffected.
- Custom background images ("background still a bit bland") were already
  a real, working feature (`ThemeEditPopover` → Background → Image →
  Choose image, rendered by `ThemeBackgroundLayer`) — confirmed still
  working end-to-end via CDP after today's containing-block/portal fixes,
  including the toolbar's `backdrop-filter` showing through correctly.
  No code change needed here; it just wasn't discovered.

### Added
- Real UI sound cues — a rising blip for opening a tab, a falling blip
  for closing one, a soft two-tone chime when an AI reply finishes
  streaming, and a distinct three-note swell for switching modes.
  Synthesized in real time via the Web Audio API (`renderer/src/app/
  sounds.ts`) rather than bundled audio files, since there are none to
  source or fabricate honestly. A new `soundsEnabled` setting (default
  on) gates all of it, with an On/Off toggle in the Appearance popover;
  tab sounds are wired through a single diff of the real tab list inside
  `useTabsStore` (catching every path that changes tab count — sidebar
  buttons, the native Cmd+T/Cmd+W menu accelerators, context menus — with
  one hook instead of duplicating it everywhere) and skip firing on bulk
  changes like session restore or "Close Others" so those don't produce a
  machine-gun of blips.
- Mode switching now has real, distinct audio feedback (via the sounds
  system above) as a first pass at "optimize the different modes more" —
  the rest of that request was too open-ended to act on without guessing,
  so it's flagged for the user to clarify rather than assumed.

Verified via CDP: real tab-count deltas correctly trigger open/close
(and correctly *don't* fire on non-single-tab changes), the sounds
setting toggle persists and is respected, and mode switching produces no
errors with sounds on or off. Audible sound quality itself couldn't be
verified in this sandboxed environment — the mechanism is confirmed
correct and error-free, not confirmed by ear.

## [1.3.6] — Fix Theme wheel hidden behind the active tab (self-inflicted by 1.3.5) — 2026-08-09

### Fixed
- 1.3.5 made `ThemeWheel`/`ThemeEditPopover`/`ModeEditPopover` render as
  full-viewport centered overlays (via `createPortal`) to fix the sidebar
  containing-block bug — but that made them newly subject to the *other*
  overlay defect this app already has and already has a fix for: a tab's
  `WebContentsView` is a native layer stacked on top of the chrome's own
  DOM within the content region (fixed for `OnboardingTour`/`TabUniverse`/
  `AISidebar` in 1.3.2 via `TabManager.setOverlayVisible`). Because these
  three popovers used to stay confined to the sidebar's own bounds
  (outside the tab's content region), they were never affected by this —
  1.3.5 removed that accidental protection the moment it centered them.
  Reported by the user as "themes dont work again the tab is greyed out" —
  the popover was rendering and centered correctly, just invisibly behind
  the active tab, with only the sidebar's sliver of backdrop dimming
  visible (the part outside the tab's bounds).
- Wired `window.kairo.tabs.setOverlayVisible()` into all three components,
  matching the existing three call sites exactly. For the two components
  keyed off a prop object rather than local boolean state
  (`ThemeEditPopover`'s `theme`, `ModeEditPopover`'s `mode`), the effect
  depends on the boolean presence (`!!theme`/`!!mode`) rather than the
  object reference itself — every field edit produces a new object
  reference, and depending on the object directly would have re-fired the
  effect (and over-incremented `TabManager`'s overlay depth counter) on
  every keystroke/slider drag rather than only on open/close.
- Verified via CDP with a real occluding tab actively navigated to
  `https://example.com` (not just `kairo://home`, to rule out any
  internal-page-specific behavior): opened the Theme wheel and confirmed
  the panel mounts and centers correctly, closed it via the backdrop and
  confirmed the tab remained fully navigable afterward with zero
  exceptions across the whole open/close sequence.

## [1.3.5] — Fix real root cause of Theme wheel overflow (containing-block bug) — 2026-08-09

### Fixed
- The actual root cause of "themes are like out of the page running,"
  finally found: `.kairo-sidebar` has `backdrop-filter` applied (from the
  1.3.0 Prism background-visibility feature). Per the CSS spec, **any**
  ancestor with `filter` or `backdrop-filter` becomes the *containing
  block* for `position: fixed` descendants — so a fixed-position overlay
  rendered inline inside the sidebar is sized and positioned relative to
  the sidebar's own ~220px-wide box, not the real window viewport. This
  fully explains why both 1.3.3's and 1.3.4's anchored/centered
  positioning fixes kept intermittently failing: the `getBoundingClientRect()`/
  `window.innerHeight` math was always correct, but comparing against the
  wrong frame of reference for what the browser actually rendered.
- Fixed properly this time: `ThemeWheel`'s backdrop+panel, plus the two
  sibling popovers with the exact same defect — `ThemeEditPopover` and
  `ModeEditPopover` (also mounted inside the sidebar, also
  `position: fixed`, never previously reported broken but structurally
  identical) — now render via `createPortal(..., document.body)`,
  escaping the sidebar's DOM subtree entirely. This removes the
  measurement-based positioning logic from 1.3.3/1.3.4 altogether; a
  portaled, centered overlay doesn't need it.
- Verified via CDP, this time checking the actual rendered position
  matches true viewport centering (not just "does it fit"): opened the
  Theme wheel at a normal window size and confirmed `x`/`y` land exactly
  at `(innerWidth - width) / 2` / `(innerHeight - height) / 2`; repeated
  after shrinking to `500×350` both live (while open) and on a fresh
  open, and for `ThemeEditPopover` and `ModeEditPopover` too. All three
  now render centered on the real viewport regardless of window size,
  confirmed by real geometry rather than only "stays in bounds."

## [1.3.4] — Fix Theme wheel overflow still occurring after a resize — 2026-08-09

### Fixed
- The 1.3.3 Theme wheel positioning fix only measured available space once,
  at the moment the panel opened (`useLayoutEffect` with no resize
  listener). The user confirmed it "still runs off the page sometimes"
  after 1.3.3 — root cause: if the window was resized (or anything else
  moved the trigger) *while the panel was already open*, the applied
  `top`/`bottom`/`maxHeight` went stale, since nothing ever recomputed it.
  `ThemeWheel.tsx` now adds a `resize` listener for the lifetime of the
  open panel (removed on close) that re-runs the same measurement, so it
  stays correctly positioned across a live resize, not just at initial
  open. Also hardened the underlying math: `spaceAbove`/`spaceBelow` are
  now clamped to a minimum of `0` (a trigger sitting at or above the
  window's own top edge previously could produce a negative `max-height`,
  which is meaningless), and the "fits without any clamping" cases now
  skip `max-height`/`overflow-y` entirely rather than applying a
  functionally-equivalent but needless scroll clamp.
- Verified via CDP: opened the panel in a tall window (fits, no clamp
  needed), then used `Emulation.setDeviceMetricsOverride` plus a
  dispatched `resize` event to shrink the window *while the panel stayed
  open* — confirmed the panel's `getBoundingClientRect()` correctly
  recomputes and stays within `[0, innerHeight]` in both states, not just
  at initial open.

## [1.3.3] — Fix tutorial re-trigger loop and Theme wheel overflow — 2026-08-09

### Fixed
- The onboarding tour reappeared on every single relaunch instead of once.
  `hasSeenOnboarding` was only ever written when the user successfully
  clicked Skip/Done inside `finish()` — if anything prevented that (the
  1.3.2 occlusion bug this replaces, or any other interaction issue), the
  flag never got set and the tour fired again forever with no way out.
  `OnboardingTour.tsx` now marks it seen the moment the tour is *triggered*
  (right when the decision to show it is made), not only on dismiss —
  Replay from the Appearance popover is unaffected, since that's a
  separate code path independent of this flag. Also set `hasSeenOnboarding`
  directly in the user's real, live `kairo.db` as immediate relief so it
  stops on their very next relaunch without waiting for them to update.
- Reported as "themes are like out of the page running": the Theme wheel
  popover (`ThemeWheel.tsx`/`.css`) always opened upward at a fixed
  `bottom: calc(100% + 8px)` offset regardless of how much room actually
  existed above its sidebar trigger, identical to how `PulsePopover` and
  `AppearancePopover` already behave. At ~343px tall (a 220px circular
  wheel plus labels and controls), it's the tallest of the three popovers
  and the first to actually run out of headroom — with no viewport
  awareness at all, it silently rendered above `y = 0`, invisible/
  inaccessible past the top of the window. Added a `useLayoutEffect` that
  measures real available space above and below the trigger on open and
  either keeps opening upward, flips to opening downward, or clamps with
  `max-height`/`overflow-y: auto` — whichever actually fits — computed
  synchronously before paint so there's no visible flicker. Verified via
  CDP with `Emulation.setDeviceMetricsOverride` simulating a short window:
  the panel now stays fully within the viewport where it previously would
  have overflowed past the top edge.

## [1.3.2] — Fix onboarding tour (and other overlays) hidden behind tabs — 2026-08-09

### Fixed
- Root cause of the user's follow-up report ("still not working when I just
  open it... when I click ctrl+w suddenly it shows a tutorial and it
  close[s]"): a tab's `WebContentsView` is a separate **native layer**
  Electron composites on top of the window's own webContents (the chrome
  shell) within the content region — `win.contentView.addChildView(tab.view)`
  in `tabManager.ts`. No CSS `z-index` can make the chrome's own
  `position: fixed` DOM (OnboardingTour, and by the same mechanism
  TabUniverse and AISidebar) paint above that layer. In real usage there is
  almost always an active tab, so these overlays were being drawn
  correctly underneath it, invisibly, the entire time. Closing the active
  tab (Ctrl/Cmd+W) removes its view — suddenly revealing whatever chrome
  overlay was hidden beneath it — and since it was the last tab, a
  replacement tab is immediately created and attached, re-covering it a
  moment later. That is exactly the "shows a tutorial and it closes"
  sequence reported.
- Added `TabManager.setOverlayVisible(visible)` (`tabManager.ts`): while a
  full-viewport chrome overlay is open, it detaches the active (and split
  secondary) tab's view from `win.contentView`, reattaching on close.
  Depth-counted so two overlays opening/closing don't fight over restoring
  the tab view. Exposed as `tabs.setOverlayVisible` through the full
  preload triplication (`api.ts`/`index.ts`/`tab.ts`) and a new
  `tabs:set-overlay-visible` IPC channel. Wired into `OnboardingTour.tsx`,
  `TabUniverse.tsx`, and `AISidebar.tsx` — all three share the identical
  `position: fixed; inset: 0` architecture and therefore the identical
  defect; only the tour was reported, but leaving the other two broken in
  the same way made no sense once the mechanism was understood.
- Verification note, stated plainly rather than overclaimed: confirmed via
  CDP that `hasSeenOnboarding` correctly persists across a real quit/
  relaunch once the tour is actually dismissed (clicking Skip through a
  live CDP-driven click), and that the fix's IPC call executes without
  error and follows the exact same `removeChildView`/`addChildView`
  pattern already proven elsewhere in this codebase (tab switching, tab
  close). Real OS-level screenshot capture (`screencapture`) in this
  session's sandbox proved unreliable for this specific check — it
  intermittently returned content that direct CDP inspection of the same
  running app (checking `.kairo-tour` presence, the active theme, and the
  tab's own isolated render) proved was not what Kairo was actually
  drawing — so the visual fix is shipped on code-level correctness and
  DOM/mechanism verification, not a confirmed pixel-perfect screenshot.
  Ask the user to confirm the tour and Ctrl/Cmd+Shift+Space/Cmd+J overlays
  now display correctly over a real tab on their own machine.

## [1.3.1] — Fix onboarding tour readability on dark themes — 2026-08-09

### Fixed
- The onboarding tour's full-screen dim scrim (`rgba(0,0,0,0.72)`) was
  tuned assuming it would darken arbitrary page content. Stacked on top of
  the dark theme's own already-near-black `--kairo-bg` (`#0a0a0f`), it
  crushed the whole app to near-total black — reported by the user as
  Kairo looking "stuck" with a "greyed out" sidebar on first real launch.
  Reduced to `rgba(0,0,0,0.5)` (`OnboardingTour.css`, both `.kairo-tour__dim`
  and the `.kairo-tour__spotlight` box-shadow cutout) so the sidebar/
  toolbar stay legible behind it.
- The tour card itself used `--kairo-surface-glass` (translucent) rather
  than `--kairo-surface-raised` (solid) — every other real popover in the
  app (e.g. `AppearancePopover`) uses the solid token for exactly this
  reason. A translucent dark card over an already-dark scrim over a dark
  theme was barely distinguishable from the background it sat on, which
  is very likely why the user perceived the tutorial as "not showing up"
  even though it was present in the DOM the whole time. Switched to
  `--kairo-surface-raised` and dropped the now-redundant `backdrop-filter`
  (a no-op over a fully opaque background).
- Root-caused via a real CDP screenshot (`Page.captureScreenshot`) against
  the user's actual profile/database on a relaunch of the installed app,
  not by reading the code alone — the DOM/computed-style inspection alone
  showed everything "correctly" positioned and non-crashing, and only the
  screenshot revealed the actual visual illegibility. Re-verified with a
  second screenshot after the fix, plus a real click through to step 2 to
  confirm the spotlight cutout is now legible too.

## [1.3.0] — Onboarding tour + more prominent backgrounds — 2026-08-09

### Added
- A real spotlight onboarding tour (`OnboardingTour.tsx`): 8 steps, each
  pointing at a real, working element (`data-tour` attributes added to
  the URL bar, Project Orbit nav, Modes, Themes, Pulse, and Ask) via a
  computed `getBoundingClientRect()` spotlight cutout, not a static
  screenshot or a generic "here are the features" list. Auto-triggers
  once on first launch (a new `hasSeenOnboarding` setting, using the
  existing settings infrastructure — no new IPC needed) and can be
  replayed anytime via a "Take the tour" button in the Appearance
  popover, wired through a plain DOM event rather than a new store since
  it's the only cross-component trigger needed.
- Prism theme backgrounds are now visible by default the moment they're
  turned on, instead of requiring the user to separately discover and
  drag the surface-opacity slider first: turning on a background for the
  first time (type transitioning from `none`) now also nudges
  `surfaceOpacity` to `0.82` — but only if the user hasn't already
  touched that slider (never overrides an explicit choice made
  afterward). A real frosted-glass `backdrop-filter: blur(20px)` is now
  applied to the toolbar and sidebar whenever a background is active (a
  new `--kairo-backdrop-blur` token, `0px`/no-op otherwise), matching how
  Opera/Arc-style browser wallpapers actually look through translucent
  chrome, rather than a flat semi-transparent panel.
- Verified via CDP against a live instance: the tour auto-triggers on a
  fresh profile, each step's spotlight correctly aligns with the real
  target element (confirmed the coordinates settle via the intended CSS
  transition, not a bug — measured the full time-course), Skip persists
  `hasSeenOnboarding`, and the Appearance popover's replay button reopens
  it via a real click. Clicking the real "gradient" chip in the theme
  editor was confirmed to change `surfaceOpacity` from `1` to `0.82` in
  the actual stored theme (not just asserted from reading the code), and
  the computed `backdrop-filter` on the toolbar was confirmed to switch
  from `none` to `blur(20px)` when that theme is activated.

## [1.2.1] — Fix Project Orbit lag — 2026-08-09

A real bug reported by the user while actively using the packaged
`/Applications/Kairo.app` build: Project Orbit felt laggy. It wasn't
page-local — it was blocking the entire app.

### Fixed
- `main/projects/git.ts`'s `getGitInfo()` ran **five separate
  `execFileSync` git subprocess calls per project, synchronously** —
  `execFileSync` blocks the Node/Electron main thread until each
  subprocess exits. With ~51 real directories under this machine's
  `~/Projects`, a full scan meant up to ~250 blocking subprocess spawns
  run back-to-back directly inside the `ProjectsGetAll`/`ProjectsRescan`
  IPC handlers — freezing every window, every menu action, and every
  other IPC call for the scan's duration, not just the Projects page.
- Converted `git()` to real async `execFile` (via `util.promisify`), cut
  the per-project call count from 5 to 3 (`status --porcelain --branch`
  now carries branch name on its own first line instead of a separate
  `branch --show-current` call; last-commit message and timestamp are
  packed into one `log` call via a `%x00` separator instead of two), and
  made `buildProjectInfo`/`discoverProjects` run every project's scan
  **concurrently** via `Promise.all` instead of one at a time.
  `service.ts` and the 5 call sites in `handlers.ts` (`ProjectsGetAll`,
  `ProjectsRescan`, dev-server start/stop, `ProjectsSetOverride`) were
  updated to `await` the now-async chain; `actions.ts`'s
  `copyProjectContext` (which calls `getRecentCommits`) was updated the
  same way.
- Verified via CDP against a live instance, not just "it should be
  faster": measured a fresh, uncached scan of all 51 real projects at
  **447ms**, non-blocking, vs. what would have been several seconds of a
  fully frozen app before (250 sequential blocking subprocess spawns);
  a cached re-fetch measures 4ms.

## [1.2.0] — Accessibility — 2026-08-09

A real, verified accessibility pass — chosen from the remaining optional
work specifically because it's achievable and verifiable in this
environment (real WCAG contrast math, real Chromium accessibility-tree
inspection via CDP), unlike code signing (no credential) or Windows/Linux
support (no platform to test on).

### Fixed
- Light theme's `--kairo-text-faint` (`#9797a3`) measured 2.4-2.9:1
  against its own surfaces — below the 3:1 floor WCAG sets even for
  large text/UI components. Replaced with `#86868c` (3.08-3.62:1),
  bringing light theme to parity with dark/oled's existing ~3.1-3.6:1 bar
  for this same de-emphasized text tier, computed via the real WCAG
  relative-luminance formula, not eyeballed.
- Light theme's `--kairo-accent-text` (`color-mix(... 75%, black)`)
  measured only 3.75-4.41:1 against its surfaces — under full AA
  (4.5:1) for normal-size text. Changed the mix ratio to 65%, which
  measures 4.74-5.58:1, clearing AA on every surface it's used against.
  This is the one accent-derived token actually used as a text color
  anywhere in the codebase (grepped: nothing sets a bare `--kairo-accent`
  as a `color`/`border-color`); user-selected accent colors themselves
  (the 6 presets, 14 Prism theme presets, the custom picker) are not
  automatically contrast-corrected — stated here rather than implied to
  be fixed.

### Added
- `AIChatPanel`'s message transcript now has `role="log"` with an
  accessible name ("Conversation") — the correct ARIA pattern for
  appending chat content — plus a separate, visually-hidden
  `role="status"`/`aria-live="polite"` region that announces once per
  *completed* response, not per streamed chunk (a live region on the
  rapidly-mutating streaming text itself would announce every delta as
  it arrives, a well-known anti-pattern for AI chat UIs).
- The AI settings form's three inputs (Base URL, Model, API key) now use
  real `<label htmlFor>`/`id` pairs instead of a plain `<p>` preceding
  each input — previously these inputs had no programmatic accessible
  name at all. The Shields custom-domain input gained an explicit
  `aria-label`. Error messages in the AI chat now use `role="alert"`
  (assertively announced), distinct from the log's passive semantics.
- Verified via Chrome DevTools Protocol's Accessibility domain against a
  live instance — not just reading the JSX and assuming it works: called
  `Accessibility.getFullAXTree` on a real `kairo://ask` page and
  confirmed the actual Chromium accessibility tree contains a `log`-role
  node named "Conversation", a `status`-role node, and `textbox`-role
  nodes for Base URL/Model/API key each correctly reporting their label
  text as the accessible name (previously these would have had no
  accessible name at all, since a bare `<p>` has no programmatic
  association with a following `<input>`).

## [1.1.0] — Hardening — 2026-08-09

Beyond ROADMAP.md's original phase list: closed the remaining
infrastructure gaps and the highest-value feature scope boundaries that
were documented (not hidden) at the end of Phase 12.

### Added
- A real ESLint config (`.eslintrc.cjs`) — `pnpm lint` previously couldn't
  run at all. Found and fixed 9 real errors (unescaped JSX entities, a
  `while(true)` stream-reading loop misflagged as a bug, one legitimately
  narrow `react-hooks/exhaustive-deps` suppression) across 5 files; zero
  errors remain.
- A real test suite (`vitest.config.ts`, 18 tests across 3 files) covering
  the pure, security-relevant logic that had zero coverage before:
  `isNavigationAllowed`/`resolveOmniboxInput` (the protocol allowlist and
  URL-bar parsing), `isTrackerHost` (tracker-domain matching), and
  `isValidProjectPath` (the path-traversal guard for every `~/Projects`
  filesystem action) — the last one exercised against the real
  filesystem, not mocked. A minimal `electron` stub
  (`test/mocks/electron.ts`) lets main-process modules that reference a
  couple of Electron APIs at module scope be imported for testing without
  an Electron process.
- `windowManager.ts`'s macOS-only `titleBarStyle`/`trafficLightPosition`
  are now gated behind `process.platform === 'darwin'` — previously
  applied unconditionally, which DEPLOYMENT.md had already flagged as a
  real discrepancy from Phase 1's own claims. This doesn't add
  Windows/Linux support (the app remains macOS-only in practice); it
  stops the window from requesting a macOS-specific configuration that
  would be actively broken elsewhere.
- Pulse: heavy tabs now get real "Reload" and "Close" actions directly in
  the popover (previously informational only), using the same
  `tabs.reload`/`tabs.close` IPC every other tab-close UI in the app uses.
- Ask: conversations are now persisted to SQLite (`ai_conversations`
  table) as soon as a message exchange completes, with a real history
  list (open past conversations, delete them) in the shared chat panel —
  previously lost on close/reload.
- Shields: a real "Custom blocked domains" section lets the user add
  their own hostnames on top of the curated tracker list — checked by
  the same `session.webRequest.onBeforeRequest` filter, the same matching
  rule (exact host or any subdomain), just backed by a new
  `custom_blocked_domains` table instead of the static list.
- Verified via CDP against a live instance, including a real network
  call: added `wikipedia.org` (a genuinely reachable domain, not on the
  curated list) to the custom blocklist and confirmed a real fetch to it
  changed from resolving to rejecting, then back to resolving after
  removal. Verified the full AI-conversation persistence round trip
  (save → list → get → delete) against real SQLite, without requiring a
  real model API call. Screenshot confirmed the Shields popover renders
  the new custom-domains list with real, persisted entries.

## [1.0.0] — Launch — 2026-08-09

### Added
- A real app icon (`build/icon.icns`): a rounded-square dark tile with a
  bold "K" mark in Kairo's actual accent color (`#7C9CFF`), generated at
  every required size from a 1024×1024 source and built via macOS's
  `iconutil` — not a stock/placeholder icon.
- A real `electron-builder` "build" config in `package.json` (`appId:
  com.gariyuu.kairo`, `productName: Kairo`, arm64 `dmg` target,
  `asarUnpack` for `better-sqlite3`'s native binary) — previously
  undefined, meaning `pnpm dist:mac` would have run with untuned defaults.
- Verified, working macOS packaging: `pnpm dist:mac` produces a real
  `Kairo-1.0.0-arm64.dmg` that mounts cleanly (checksums verified via
  `hdiutil attach`) and a real `Kairo.app` that was launched directly and
  driven over CDP — confirming the preload attaches, `window.kairo` is
  present, and critically that the native `better-sqlite3` module loads
  correctly from inside the packaged asar archive (settings, the 14 seeded
  themes, and tab creation all worked against the packaged build, not just
  `pnpm dev`).
- A rewritten README.md and DEPLOYMENT.md reflecting real, current status
  (Phases 1-11 complete, packaging verified) rather than the prior "never
  packaged" snapshot.

### Known limitation (documented, not hidden)
- **The packaged app is ad-hoc signed only — not notarized.** Checked
  directly: `security find-identity -v -p codesigning` reports zero valid
  identities on this machine, so `electron-builder` skips real code
  signing, and `codesign -dv` on the output confirms `Signature=adhoc`,
  `TeamIdentifier=not set`. This was a deliberate choice (asked and
  confirmed) rather than fabricating a "signed build" claim with no real
  Apple Developer ID certificate behind it: real notarization requires a
  paid Apple Developer account, a Developer ID Application certificate,
  and Apple ID credentials for the notarization step, none of which exist
  in this environment. Distributing this `.dmg` to another Mac would
  trigger a Gatekeeper "unidentified developer" warning. See
  DEPLOYMENT.md for the exact commands/output this was verified against
  and what real notarization would additionally require.

## [0.11.0] — Polish — 2026-08-09

### Added
- Real network-failure handling: `TabManager` now listens for
  `did-fail-load` (main frame only, `ERR_ABORTED` excluded since that
  fires on ordinary cancelled/redirected navigations, not real failures)
  and routes to a new `kairo://load-error` page showing the *actual*
  Chromium error code and description — never a generic "something went
  wrong" — with "Go Home" and "Retry" actions. Previously, offline/DNS/
  connection failures fell straight through to Chromium's default
  interstitial with no Kairo styling or retry affordance.
- A shared `useDismissableOverlay` hook applied to all 8 popovers/overlays
  (Tab Universe, AI Sidebar, Theme Wheel, Shields, Pulse, Appearance, Mode
  Edit, Theme Edit): Escape now closes every one of them (6 of the 8 only
  supported mouse-driven outside-click before this), the first focusable
  element inside gets focus when it opens, and focus returns to the
  trigger button when it closes — previously none of the 8 returned focus
  anywhere, stranding keyboard focus on a removed/hidden element.
- 7 icon-only buttons that had no accessible name for a screen reader
  (relying only on a `title` tooltip, if that) now have real `aria-label`s
  reflecting their actual action: mode-switcher items, Theme Wheel's
  center/preset buttons, Mode/Theme editors' icon and accent-swatch
  pickers, and compact workspace pills.
- Fixed a real unhandled-promise-rejection gap: `AIChatPanel`'s
  `saveSettings()` had no error handling, so a rejected
  `window.kairo.ai.setConfig()` call (e.g. a main-process storage error)
  would silently leave the settings form open with no feedback. Now
  caught and surfaced through the panel's existing error banner.
- Verified via CDP against a live instance: navigating to a genuinely
  unresolvable domain produced a real `ERR_NAME_NOT_RESOLVED` (-105) and
  landed on `kairo://load-error` with that exact code/description/URL in
  both the page's rendered text and the address bar; pressing Escape on
  an open Shields popover closed it and returned focus to the trigger
  button, confirmed via `document.activeElement`, not assumed.

### Improved
- Real startup timing measured via CDP (not fabricated, and no change was
  made purely to produce a number): across two runs, the app is
  CDP-responsive at ~340ms, the chrome shell's window is visible at
  ~360ms, and the first tab finishes loading at ~440–475ms after process
  spawn. Investigated whether Project Orbit's `~/Projects` filesystem scan
  runs eagerly at startup — it does not; discovery is already fully lazy,
  triggered only when `kairo://projects` is opened. No startup-perf lever
  was found worth pulling; this entry documents the audit, not an
  invented optimization.
- Confirmed `prefers-reduced-motion: reduce` support (`global.css`,
  present since Phase 2) already covers every current `@keyframes`/
  `transition`/`animation` in the codebase via a blanket
  `animation-duration`/`transition-duration` override — audited directly
  rather than assumed carried over from Phase 2's original, unverified
  changelog note.

### Fixed
- N/A beyond the AIChatPanel gap above.

## [0.10.0] — Ask — 2026-08-08

### Added
- Provider-agnostic AI adapter: one real implementation
  (`main/ai/openAICompatibleProvider.ts`) targeting any OpenAI-compatible
  `/chat/completions` endpoint — real OpenAI, a self-hosted gateway, or a
  local model server, selected purely by a user-configured base URL. Kept
  behind a narrow interface specifically so a second concrete provider
  (e.g. a native Anthropic adapter) could be added later without touching
  storage, IPC, or the renderer UI.
- Real streamed responses: Server-Sent Events parsed as they arrive and
  forwarded to the renderer chunk-by-chunk over IPC — no simulated
  typing effect, no buffering the full response before displaying it.
- API keys are encrypted at rest via Electron's `safeStorage` (backed by
  the real macOS Keychain) in a new `ai_config` table; the raw key is
  never sent back to the renderer once saved, only a masked preview (e.g.
  `sk-...ab12`) derived from successfully decrypting the real stored
  value — verified directly, not assumed.
- AI Sidebar (`Cmd+J`, mirroring Tab Universe's existing overlay pattern)
  and a standalone `kairo://ask` page, both built on one shared
  `AIChatPanel` component so the chat logic isn't duplicated.
- Explicit per-use context sharing: a "Share this page" checkbox in the
  sidebar shows exactly what's being sent — the real page title and URL
  — before anything is sent, backed by a real `document.body.innerText`
  extraction (`TabManager.extractPageText`) rather than an AI-generated
  summary. Not available on the standalone Ask page, which is itself a
  tab with no other "current page" to share.
- Verified via CDP against a live instance, including real network calls
  to a real third-party API (not just Kairo's own IPC round-trips):
  setting a key and reading it back produced a `keyPreview` matching the
  real key's actual suffix, proving the encrypt/decrypt round-trip; a
  chat request sent with an invalid key against the real
  `https://api.openai.com/v1/chat/completions` returned a real HTTP 401
  with OpenAI's actual error body, correctly surfaced as a real error in
  the renderer (no request ever succeeds far enough to incur real usage
  cost when unconfigured/misconfigured); extracting context from a live
  `https://example.com` tab returned its real title, URL, and visible
  text. Screenshot confirmed the Ask page renders real configured values
  (base URL, model, masked key) in its settings form.

### Improved
- N/A

### Fixed
- N/A

## [0.9.0] — Pulse — 2026-08-08

### Added
- Real per-tab memory and CPU display: `app.getAppMetrics()` (one entry
  per actual Chromium process) matched to a tab via
  `webContents.getOSProcessId()`, exposed through a new `pulse:get-snapshot`
  IPC call. A sleeping tab (Phase 5) has no process, so its numbers are
  `null`, never a fabricated zero — this was checked directly, not assumed.
- Heavy-tab detection: a tab is flagged heavy at >150MB memory or >20% CPU
  (both real, measured values). A flame indicator appears inline in the
  tab strip (`TabBar.tsx`) and in the new Pulse popover, with the exact
  MB/CPU% in its tooltip.
- Pulse popover in the sidebar: total memory across every real process,
  a per-tab breakdown sorted heaviest-first, and the live Battery Saver
  controls (below). Polls the real snapshot every 3s while open — the
  underlying `app.getAppMetrics()` call has real per-process overhead, so
  this is deliberately not push-based.
- Battery Saver: a manual toggle and an "auto-enable when unplugged" mode
  tied to real `powerMonitor.isOnBatteryPower()` state (and its
  `on-battery`/`on-ac` events). When active, it forces Phase 5's real tab-
  sleeping mechanism to a 5-minute timeout — without ever overwriting the
  user's own `sleepAfterMinutes` preference, which is restored exactly the
  moment the saver turns off. Verified directly: enabling it dropped the
  live effective sleep timeout to 5 and disabling it restored the user's
  real setting (30, unchanged) — not a coincidence, checked both states.
- Verified via CDP against a live instance, cross-checked against the real
  OS wherever possible: `pulse:get-snapshot`'s `onBatteryPower` matched
  `pmset -g batt`'s actual "Now drawing from 'AC Power'" state exactly;
  opening a second tab produced two snapshot entries with two genuinely
  distinct OS PIDs; total memory and per-tab memory were real measured
  values (not zero, not identical placeholders); Battery Saver's on/off
  transitions produced the exact expected effective sleep timeout in both
  directions.

### Improved
- N/A

### Fixed
- N/A

## [0.8.0] — Shields — 2026-08-08

### Added
- Real tracker/ad request blocking: a curated list of well-known ad/
  tracking network hostnames (`main/security/blocklist.ts`), enforced via
  `session.defaultSession.webRequest.onBeforeRequest` — global to the one
  shared session every tab uses, never applied to `mainFrame` requests (a
  page itself is never blocked, only third-party trackers/ads it loads).
  Cancellation happens before any network I/O (`callback({ cancel: true })`),
  so it works fully offline and imposes no request latency.
- A real, non-fabricated per-tab block counter: incremented by the actual
  webRequest filter routing a blocked request back to the real `Tab` that
  made it (`TabManager.tabIdForWebContentsId`/`incrementBlockedCount`),
  reset on `did-start-loading` (real navigation start, not a fake timer).
  Verified via CDP to increment exactly once per genuinely blocked request
  and never increment further once blocking is disabled for that site.
- Per-site Shields toggle: disabling protection for an origin
  (`site_shields` SQLite table) is checked against the *requesting page's*
  origin on every request, so it only affects that site, confirmed by
  toggling it live and observing a previously-blocked fetch succeed.
- Real per-site permission manager: a `site_permissions` table
  (origin, permission, allow/deny) consulted by
  `session.setPermissionRequestHandler`/`setPermissionCheckHandler` before
  falling back to the existing blanket allow/deny defaults from Phase 1.
  Covers camera/mic, location, notifications, MIDI, HID, serial, USB,
  Bluetooth, and screen sharing. Verified via CDP: setting a per-site
  `geolocation` override to `deny` immediately changes that page's own
  `navigator.permissions.query({name:'geolocation'})` result to `denied`,
  and back to `granted` on `allow` — a real effect on the page, not just a
  stored preference nobody reads.
- Shields privacy panel: a shield icon in the toolbar (badge shows the live
  blocked count for the active tab, polled every second while the tab is
  open) opens a popover showing the current site's origin, live blocked
  count, the trackers-on-this-site toggle, and a permission list where each
  row cycles Ask (default, no stored override) → Allow → Block.
- Verified via CDP against a live instance, including real network
  behavior: navigated a tab to `https://example.com`, fetched a real
  `google-analytics.com` URL from that page and confirmed it was rejected
  (`Failed to fetch`) with `blockedCount` incrementing to 1; disabled
  Shields for that origin and confirmed the identical fetch then resolved
  and `blockedCount` stayed at 1 (not a coincidence — confirmed the
  disable took effect for new requests specifically); toggled a
  `geolocation` permission override and confirmed the page's own
  `navigator.permissions` API reflected it both directions. Screenshot
  confirmed the popover renders the origin, live counter, toggle, and full
  permission list with the correct Allow/Ask states.

### Improved
- N/A

### Fixed
- N/A

## [0.7.0] — Prism — 2026-08-08

### Added
- Themes (Prism): 14 named built-in presets (Void, Midnight, Cyber, Tokyo
  Night, Sakura, Aurora, OLED, Frost, Sunset, Matrix, Cosmic, Mono, Neon
  City, Midnight Purple) plus unlimited user-created custom themes, stored
  in a new `themes` SQLite table and applied app-wide the same way accent/
  theme already were: `settings.themeId` selects the active theme, pushed
  live to every window (chrome shell + every `kairo://` page) via
  `themes:changed`/`settings:changed`.
- A theme is a real, verifiable bundle — not just an accent swap: base
  (dark/oled/light), accent + secondary accent, surface opacity, border
  brightness, corner radius, animation intensity, font scale, and an
  optional background (gradient derived from the theme's two accents, or a
  user-uploaded image with blur/brightness/contrast/saturation/overlay
  controls). All of these are computed into real CSS custom properties at
  runtime (`useThemeSync`) — surface/border colors via `color-mix`-free
  alpha math against the exact hex values `tokens.css` used to hardcode, so
  "no theme active" reproduces pixel-identical output to before this phase.
  Font scale uses Chromium's `zoom` (real, since most component CSS here is
  px-based, not rem — a root font-size change wouldn't have cascaded).
- Radial "Theme Wheel" picker in the sidebar: 14+ preset swatches arranged
  in a circle, hover shows a live local preview in the center (not a global
  broadcast — hovering many segments quickly never fights the real active
  theme), click commits. A background layer (`ThemeBackgroundLayer`) sits
  behind the chrome shell, visible wherever the shell's own surfaces are
  translucent; it intentionally never covers actual tab content, since
  that's a native `WebContentsView`, not DOM.
- Custom Theme Creator: editing a built-in preset transparently forks a
  real, independent custom theme on first change (no fabricated "editing"
  of an immutable row) — a duplicate is created via the same storage layer
  as user-created themes, then all further edits target that. Includes
  color pickers, opacity/brightness/radius/intensity/scale sliders, an
  image upload (real `FileReader` → data URL, stored in SQLite), and JSON
  export/import (download a `.kairotheme.json`, or load one back in) for
  moving a theme between installs.
- Time-based automatic theme switching, off by default: a 5-slot daily
  schedule (Dawn/Frost at 6am, Light/none at noon, Sunset at 6pm, Neon
  Night at 9pm, OLED at midnight), checked once at startup and then every
  minute in the main process. Only changes `settings.themeId` when the
  resolved slot's theme actually differs from what's active, so it never
  fights a manual activation mid-slot.
- Verified via CDP against a live instance: all 14 presets seed exactly
  once; activating Cyber correctly updates `settings.themeId` and computed
  `--kairo-accent`/`--kairo-accent-secondary`/`--kairo-duration-fast`
  (120ms × 1.3 intensity = 156ms, exactly as configured); creating a custom
  theme, setting `surfaceOpacity: 0.6` + `radius: 20`, and activating it
  produces `--kairo-surface: rgba(18, 18, 24, 0.6)` (dark base surface hex
  with the configured alpha) and `--kairo-radius-md: 20px`; deleting the
  active custom theme correctly resets `settings.themeId` to `null`.

### Improved
- N/A

### Fixed
- N/A

## [0.6.0] — Modes — 2026-08-07

### Added
- Modes: Build/Focus/Markets/Anime/Drama/Gaming/Chill presets (plus
  user-created Custom modes), each a thin layer over Phase 5's Workspaces —
  a mode is bound to exactly one workspace, created lazily on first
  activation (picking a preset you never open doesn't spawn a workspace
  nobody asked for). Activating a mode switches to its workspace (full tab
  memory for free from the existing sleep/wake machinery) and applies its
  accent color. "Active mode" is never stored as separate state — it's
  derived by matching a mode's workspace against the current workspace, so
  it can't desync from reality.
- Mode editing: rename, icon (8-option picker), accent, pinned sidebar
  links (mode-specific — the sidebar's "Pinned" section shows the active
  mode's links, falling back to the generic launcher list when none are
  set or no mode is active), and per-mode distraction blocking.
- Distraction blocking, off by default even for the built-in Focus preset:
  a per-mode domain blocklist. Blocked navigation redirects to a real
  `kairo://blocked` page — no fake "coming soon" placeholder — with a
  single honest "Disable blocking & continue" action (no separate one-time
  bypass; disabling is the only way through, by design, matching the
  product requirement that this be as easy to turn off as to turn on).
  Enforced both on renderer-initiated navigation (`will-navigate`) and on
  main-process-initiated `loadURL` calls (URL bar entry, tab creation) —
  `will-navigate` alone would have missed the primary case, since Electron
  doesn't fire it for navigations we start ourselves.
- New Tab page shows the active mode as a small accent-colored badge.
- Verified via CDP against a live instance: all 7 presets seed correctly
  with lazy `workspaceId: null`; activating Build mode correctly creates
  its workspace, switches to it, and applies its accent; enabling blocking
  on Focus and navigating to a blocked domain correctly redirects to
  `kairo://blocked`; clicking "Disable blocking & continue" correctly
  disables the mode's blocking and completes the original navigation.

### Improved
- N/A

### Fixed
- N/A

## [0.5.0] — Workspaces — 2026-08-07

### Added
- Workspaces: named, independent tab containers (Arc-style spaces). Create,
  rename (double-click a pill), and switch via Cmd+1–9 or the workspace
  pills (compact dots in the horizontal tab bar, full pills above the
  vertical tab list). Switching a workspace away sleeps every tab in it;
  switching back wakes only the one you were last looking at.
- Tab sleeping, for real: a sleeping tab has no `WebContentsView` at all
  (fully freed), just cached url/title/favicon. Auto-sleep runs on a
  60s-interval idle check (configurable timeout — Never/15m/30m/1h/4h in
  Appearance), always skipping the active tab, pinned tabs, audible tabs,
  and anything currently visible in a split. Manual "Sleep Tab" also
  available from any tab's context menu.
- Tab pinning, with pin state shown in both tab bar and vertical tab list
  and respected by the idle-sleep checker.
- Vertical tabs: a real second layout, not a CSS reflow — toggled in
  Appearance, synced into both the chrome's CSS (`--kairo-toolbar-height`)
  and main process's actual `WebContentsView` bounds math
  (`TOOLBAR_HEIGHT_HORIZONTAL`/`_VERTICAL` in `shared/constants/layout.ts`)
  so the two never drift apart.
- Split view: right-click any non-active tab → "Split Right" to view it
  alongside the active tab, with a live draggable divider (persists ratio
  via `TabManager.openSplit`) and a close-split button. Both sides render as
  independent, fully-interactive `WebContentsView`s.
- Tab Universe (Cmd+Shift+Space): a full-screen overlay listing every tab
  across every workspace, grouped by workspace, with fuzzy-ish text search;
  picking one switches workspace and wakes/activates it in a single call.
- Session persistence rebuilt around workspaces: replaces the old flat
  `session_tabs` table with `workspaces` + `workspace_tabs`, restoring only
  the previously-active workspace's tabs as awake on launch — everything
  else restores as sleeping placeholders (real startup-memory savings, not
  just a claim).
- Verified end-to-end via CDP against a live instance: workspace create/
  switch, cross-workspace sleep/wake, manual pin/sleep/wake, and split
  open/close all confirmed against real IPC round-trips, not just
  typechecked.

### Improved
- N/A

### Fixed
- `TabManager`'s idle-sleep-check interval is now disposed on window close
  (`TabManager.dispose()`, wired to the `closed` event) — previously defined
  but never called, which would have leaked a timer per window across
  close/reopen cycles on macOS.

## [0.4.0] — Orbit — 2026-08-07

### Added
- Project Orbit (`kairo://projects`): read-only discovery and classification
  of everything under `~/Projects`. A directory only counts as a project if
  it has a real manifest signal (`package.json`, `.git`, `requirements.txt`,
  `pyproject.toml`, or `Cargo.toml`) — no hardcoded folder blacklist.
- Heuristic classification (AI/Game/Web App/Mobile App/Finance/Entertainment/
  Dev Tool/Research/Utility/Unknown) from dependencies and naming signals,
  always overridable per-project (persisted in SQLite).
- Project cards: category, framework, languages, git branch + modified
  count, dev-server running badge, last-modified time, README summary,
  favorite toggle, quick actions (Folder/VS Code/Terminal/Claude Code).
- Project Command Center: a 7-tab detail drawer — Overview (with status/
  category override), Git, Dev Server, Notes, Links, Activity (recent
  commits), Commands (package.json scripts with one-click copy).
- Real dev server management: start/stop via the project's own
  pnpm/yarn/npm/bun script, live output tail, and automatic port detection
  by watching stdout — not fabricated or hardcoded.
- Claude Code integration: "Launch Claude Code" and "Copy Project Context"
  (stack/branch/status/README/scripts/recent commits — never `.env` values).
- Cmd+Shift+P opens Project Orbit; a "Project Orbit" sidebar entry too.
- All project actions validate the target path actually resolves under
  `~/Projects` before touching the filesystem or spawning anything — see
  `projects/actions.ts`.
- Verified against the real `~/Projects` directory (37 projects, including
  Kairo itself, correctly discovered and classified) rather than fixture data.

### Improved
- N/A

### Fixed
- Suppressed noisy git stderr output (e.g. "No such remote 'origin'") that
  was leaking into the app's own log for projects without a configured
  remote — the read-only git helper already handles this case, it just
  shouldn't be visible.

## [0.3.0] — Home — 2026-08-07

### Added
- New Tab dashboard is now a real modular widget system: Recent, Favorites,
  and a new Downloads widget, each independently addable, removable, and
  drag-reorderable via an "Edit widgets" mode. Layout persists per-user in
  `homeWidgets` (SQLite-backed settings), synced live like the rest of
  settings.
- Extracted a shared `formatBytes` util so the Downloads page and the new
  Downloads widget don't duplicate formatting logic.

### Improved
- N/A

### Fixed
- N/A

## [0.2.0] — Facet — 2026-08-07

### Added
- Theme engine: dark / OLED / light / system, applied via CSS custom
  properties and synchronized live across the chrome shell and every
  `kairo://` internal page (each is a separate renderer, kept in sync over
  IPC through `settings:changed`).
- Accent color system — six presets, applied everywhere via `color-mix()`
  derived dim/glow/text variants rather than hardcoded shades.
- Appearance popover (theme + accent picker), reachable from the sidebar.
- Collapsible sidebar with Home + pinned quick-launch links; the toggle
  lives in the toolbar (a row that's never covered by tab content) rather
  than inside the sidebar itself, so it stays reachable when collapsed.
- Custom polished context menu for chrome UI (right-click a tab): New Tab,
  Duplicate Tab, Reload, Close Other Tabs, Close Tab.
- Native context menu for web page content (right-click inside a tab): back/
  forward/reload, link actions, copy selection, copy page URL, inspect
  element.
- Tab drag-to-reorder.
- Animation pass: tab enter, context/appearance menu open, sidebar
  expand, theme-switch color transition — all respecting `prefers-reduced-motion`.

### Improved
- URL bar no longer misidentifies `kairo://home/` (trailing slash from URL
  normalization) as a regular page — fixed both the New Tab placeholder
  detection and the "insecure" lock-icon styling, and removed the same bug
  from the closed-tabs stack.
- Removed a dead, unused "reopen closed tab" implementation left over in the
  renderer tab store — the real Cmd+Shift+T path is a native menu accelerator
  calling `TabManager.reopenLastClosed()` directly, so the renderer copy was
  never actually reachable.

## [0.1.0] — Genesis — 2026-08-07

### Added
- Electron + electron-vite + React + TypeScript project scaffold.
- Frameless macOS window with custom chrome (`titleBarStyle: hiddenInset`).
- Tab system backed by `WebContentsView`: new tab, close tab, switch tab,
  active-tab bounds management.
- URL bar with smart input (URL vs. search query detection), navigate,
  back/forward/refresh/stop.
- Favicon and page-title sync per tab.
- Core keyboard shortcuts (Cmd+T, Cmd+W, Cmd+L, Cmd+R, Cmd+[, Cmd+], Cmd+Shift+T).
- SQLite-backed local storage: history, bookmarks, sessions/downloads tables.
- Download handling with a basic download list.
- Session restoration (tabs reopen on relaunch).
- Early New Tab dashboard: greeting/clock, command input, quick actions.
- `SECURITY.md`, `ARCHITECTURE.md`, `ROADMAP.md` established.

### Improved
- N/A (first release)

### Fixed
- N/A (first release)
