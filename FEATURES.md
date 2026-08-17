# Kairo — Features

Phase-by-phase, verified against actual code (not restated from prior notes).
"Verified" below means: read the implementation and/or ran it through
`pnpm build`/`pnpm typecheck`, not just "the commit message says so." Where a
feature could not be directly confirmed, it's marked so explicitly.

## Phase 1 — Genesis (0.1.0) — committed, verified

| Feature | Status | Where |
|---|---|---|
| Frameless macOS window, custom chrome | Verified | `windowManager.ts` (`titleBarStyle: 'hiddenInset'`) |
| Tabs via `WebContentsView` | Verified | `tabManager.ts` |
| URL bar, omnibox resolution (URL vs. search) | Verified | `navigation.ts` (`resolveOmniboxInput`), `URLBar.tsx` |
| Back/forward/reload/stop | Verified | `tabManager.ts` (`goBack`/`goForward`/`reload`/`stop`) |
| Favicon + title sync | Verified | `tabManager.ts` `wc.on('page-favicon-updated'/'page-title-updated')` |
| New tab / close tab / switch tab | Verified | `tabManager.ts` `create`/`close`/`activate` |
| Keyboard shortcuts (Cmd+T/W/L/R/[/]/Shift+T) | Verified | `menu.ts` accelerators |
| SQLite history/bookmarks/downloads | Verified | `storage/db.ts` schema, `storage/history.ts`, `bookmarks.ts`, `downloads.ts` |
| Download handling + list | Verified | `downloads/downloadManager.ts`, `internal/DownloadsPage.tsx` |
| Session restoration on relaunch | Verified | Rebuilt in Phase 5 around a workspace-aware snapshot (`storage/workspaces.ts`), replacing the original flat-list implementation (`storage/sessions.ts`, deleted). Verified via a real graceful-close-then-relaunch test — see PROJECT_STATE.md. |
| Early New Tab dashboard | Verified, superseded by Phase 3 | See below |

## Phase 2 — Facet (0.2.0) — committed, verified

| Feature | Status | Where |
|---|---|---|
| Theme engine: dark/OLED/light/system | Verified | `useThemeSync.ts`, `styles/tokens.css`, CSS custom properties |
| Live theme sync across all `kairo://` pages | Verified | `broadcastSettings` (`browser/broadcast.ts`) pushes to chrome + every tab's `WebContents`; tab preload only listens when on `kairo://` origin |
| Accent color system (6 presets, `color-mix()` derived) | Verified | `shared/types/storage.ts` `ACCENT_PRESETS`, `tokens.css` |
| Appearance popover | Verified | `components/chrome/AppearancePopover.tsx` |
| Collapsible sidebar | Verified | `components/chrome/Sidebar.tsx`, `setLeftInset` in `tabManager.ts` |
| Custom context menu (chrome UI) | Verified | `components/chrome/ContextMenu.tsx` |
| Native context menu (page content) | Verified | `tabManager.ts` `showPageContextMenu` |
| Tab drag-to-reorder | Verified | `tabManager.ts` `reorder`, `TabBar.tsx` |
| Animation pass, `prefers-reduced-motion` respected | Not independently re-verified visually (would require running the app); code paths for reduced-motion exist in CSS per CHANGELOG.md's description. Marked **inferred from CHANGELOG**, not re-derived from scratch. |

## Phase 3 — Home (0.3.0) — committed, verified

| Feature | Status | Where |
|---|---|---|
| Modular widget system (Recent/Favorites/Downloads) | Verified | `home/widgets/registry.ts`, `RecentWidget.tsx`, `FavoritesWidget.tsx`, `DownloadsWidget.tsx` |
| Add/remove/reorder widgets, "Edit widgets" mode | Verified | `home/NewTabPage.tsx` |
| Per-user persisted layout (`homeWidgets` setting) | Verified | `shared/types/storage.ts` (`HOME_WIDGET_IDS`, `homeWidgets` in `KairoSettings`) |
| Shared `formatBytes` util | Verified | `renderer/src/utils/formatBytes.ts` |

## Phase 4 — Orbit (0.4.0) — committed, verified

| Feature | Status | Where |
|---|---|---|
| `~/Projects` discovery, manifest-signal based | Verified | `projects/discovery.ts` `hasProjectManifest` — requires `package.json`, `.git`, `requirements.txt`, `pyproject.toml`, or `Cargo.toml`; no hardcoded folder blacklist |
| Heuristic classification (9 categories + Unknown) | Verified | `projects/classify.ts` |
| Per-project category override, persisted | Verified | `storage/projectOverrides.ts`, SQLite `project_overrides` table |
| Project cards (category, framework, git, dev-server badge, README summary, favorite) | Verified | `renderer/src/projects/ProjectCard.tsx` |
| Project Command Center, 7 tabs | Verified | `renderer/src/projects/ProjectCommandCenter.tsx` + `tabs/` (Overview/Git/DevServer/Notes/Links/Activity/Commands) |
| Real dev server start/stop, live log, port auto-detect | Verified | `projects/devServers.ts` — spawns the project's own `pnpm/yarn/npm/bun run <script>`, detects port from stdout via regex, no fabricated status |
| Claude Code launch + "Copy Project Context" | Verified | `projects/actions.ts` `launchClaudeCode`, `copyProjectContext` — context explicitly excludes `.env` contents/secret values (confirmed by reading the implementation, not just the comment) |
| Cmd+Shift+P → Project Orbit | Verified | `menu.ts` |
| All actions path-validated against `~/Projects` | Verified | `projects/actions.ts` `isValidProjectPath` used by every action before touching disk/spawning |
| "Verified against real ~/Projects, 37 projects" | **Not independently re-verified in this pass** — this specific claim comes from CHANGELOG.md and was not re-run against the current live `~/Projects` folder (which now includes projects created after Phase 4 shipped, and would return a different count). Treat the "37" figure as historical, not current. |

## Phase 5 — Workspaces (0.5.0) — DONE, verified via CDP

See PROJECT_STATE.md and SESSION_LOG.md's "Session 6" for full detail.
Multi-workspace `TabManager` (create/rename/switch, `Cmd+1`-`9`), tab
pinning, real tab sleeping (workspace-switch triggered + idle-timeout,
fully frees the `WebContentsView`), split view with a draggable divider, a
real vertical tab layout, and a Tab Universe overlay (`Cmd+Shift+Space`).
Renderer UI (`WorkspacePills`, `VerticalTabList`, `TabUniverse`,
`SplitDivider`) all built and wired in. Verified beyond typecheck/build: a
live running instance was driven over CDP to confirm workspace switch/
sleep/wake, manual pin/sleep, split open/close, and a full graceful-close→
relaunch persistence round-trip all work against real state.

## Phase 6 — Modes (0.6.0) — DONE, verified via CDP

See PROJECT_STATE.md and SESSION_LOG.md's "Session 7" for full detail.
Build/Focus/Markets/Anime/Drama/Gaming/Chill presets plus user-created
Custom modes, each bound to exactly one workspace (created lazily on first
activation, not eagerly for all 7 presets). Activating a mode switches
workspace and applies its accent; "active mode" is derived, never stored
separately. Mode editing (rename/icon/accent/pinned links/distraction
blocking) via `ModeEditPopover`. Distraction blocking is off by default
even for Focus, enforced at all three navigation call sites (not just
`will-navigate`, which doesn't fire for our own `loadURL()` calls),
redirects to a real `kairo://blocked` page with a single honest disable-
and-continue action. Verified beyond typecheck/build: preset seeding,
lazy workspace binding on activation, accent application, and the full
block → blocked-page → click-disable → continue round-trip all confirmed
against real state via CDP, including actually clicking the DOM button
rather than calling the underlying IPC method directly.

## Phase 7 — Prism (0.7.0) — DONE, verified via CDP

See PROJECT_STATE.md and SESSION_LOG.md's "Session 8" for full detail. 14
named built-in theme presets (Void, Midnight, Cyber, Tokyo Night, Sakura,
Aurora, OLED, Frost, Sunset, Matrix, Cosmic, Mono, Neon City, Midnight
Purple) plus user-created custom themes, selected via `settings.themeId`
— additive to, not replacing, Phase 2's standalone `theme`/`accent`
settings. Each theme bundles base/accent/secondary accent/surface opacity/
border brightness/radius/animation intensity/font scale/background, all
computed into live CSS custom properties by an extended `useThemeSync`
(default values reproduce pre-Phase-7 pixel output exactly, verified
directly). Radial Theme Wheel picker (`ThemeWheel.tsx`) in the sidebar
with local-only hover preview. `ThemeBackgroundLayer` paints a gradient or
uploaded image behind the chrome shell only (never behind tab content,
which is a native `WebContentsView`, not DOM). Custom Theme Creator
(`ThemeEditPopover.tsx`) forks a real independent theme on first edit to a
built-in, with color pickers, five sliders, image upload, and JSON export/
import. Time-based auto-switching (5-slot daily schedule), off by default,
checked every 60s in the main process. Verified beyond typecheck/build:
preset seeding, live activation reflected in computed CSS vars (including
a correctly-scaled animation duration), custom theme creation/update/
activation producing the exact expected computed surface color and
radius, and delete-active-theme correctly resetting `settings.themeId` —
all confirmed via CDP against a live running instance, plus a screenshot
of the rendered Theme Wheel.

## Phase 8 — Shields (0.8.0) — DONE, verified via CDP

See PROJECT_STATE.md and SESSION_LOG.md's "Session 9" for full detail.
Real tracker/ad request blocking (`main/security/shields.ts`) against a
curated static hostname list (`main/security/blocklist.ts`), enforced via
`session.defaultSession.webRequest.onBeforeRequest`, global to the one
shared session and never applied to `mainFrame` requests. Per-origin
permission overrides (`site_permissions` table) consulted by
`session.setPermissionRequestHandler`/`setPermissionCheckHandler` before
falling back to Phase 1's blanket allow/deny defaults — covers camera/mic,
location, notifications, MIDI, HID, serial, USB, Bluetooth, and screen
sharing. A real per-tab block counter (`Tab.blockedCount` in
`tabManager.ts`) incremented by the actual blocked request and reset on
real navigation start, never a simulated or estimated figure. Per-site
Shields toggle (`site_shields` table) checked against the *requesting
page's* origin. `ShieldsPopover.tsx` in the toolbar shows the live origin,
counter, toggle, and a 9-row permission list (Ask/Allow/Block, cycled by
click). Verified beyond typecheck/build with real network calls, not just
IPC round-trips: a `google-analytics.com` fetch from a live
`https://example.com` tab was actually rejected (`Failed to fetch`,
`blockedCount` → 1); disabling protection for that origin let the
identical fetch resolve while the counter stayed at 1; a `geolocation`
permission override immediately changed that page's own
`navigator.permissions.query()` result in both directions — all confirmed
via CDP against a live running instance, plus a screenshot of the rendered
Shields popover.

## Phase 9 — Pulse (0.9.0) — DONE, verified via CDP

See PROJECT_STATE.md and SESSION_LOG.md's "Session 10" for full detail.
Real per-tab memory/CPU display (`main/performance/metrics.ts`) via
`app.getAppMetrics()` matched to tabs through
`webContents.getOSProcessId()` — a sleeping tab shows no number (`null`),
never a fabricated zero, since it genuinely has no process. Heavy-tab
detection (>150MB memory or >20% CPU, both real measured thresholds)
surfaces as a flame indicator in both the tab strip (`TabBar.tsx`) and the
new `PulsePopover.tsx` in the sidebar, which also shows total memory and a
per-tab breakdown, polled every 3s while open. Battery Saver
(`recomputeBatterySaver` in `main/ipc/handlers.ts`) forces Phase 5's real
tab-sleeping mechanism to a 5-minute timeout without ever overwriting the
user's own `sleepAfterMinutes` preference, restored exactly on exit; an
auto-enable-when-unplugged mode ties the same logic to real
`powerMonitor.isOnBatteryPower()`/`on-battery`/`on-ac` state. Verified
beyond typecheck/build, cross-checked against the real OS wherever
possible: `onBatteryPower` matched `pmset -g batt`'s actual reported state
exactly; two open tabs produced two snapshot entries with genuinely
distinct real OS PIDs and distinct real memory figures; enabling/disabling
Battery Saver produced the exact expected effective sleep timeout in both
directions — all confirmed via CDP against a live running instance, plus
a screenshot of the rendered Pulse popover showing real, non-placeholder
numbers.

## Phase 10 — Ask (0.10.0) — DONE, verified via CDP

See PROJECT_STATE.md and SESSION_LOG.md's "Session 11" for full detail.
One provider-agnostic AI adapter (`main/ai/openAICompatibleProvider.ts`)
targeting any OpenAI-compatible `/chat/completions` endpoint via a
configurable base URL — a deliberate choice, made after asking the user
directly, to match the self-hosted-gateway pattern they already use
across other apps rather than building direct Anthropic/OpenAI-specific
adapters. Real streamed responses (SSE parsed as they arrive, forwarded
chunk-by-chunk over IPC). API keys encrypted at rest via `safeStorage`
(real macOS Keychain) in a new `ai_config` table; the raw key is never
returned to the renderer, only a masked preview derived from successfully
decrypting the real stored value. AI Sidebar (`Cmd+J`, same overlay
pattern as Tab Universe) and a standalone `kairo://ask` page share one
`AIChatPanel` component. Explicit opt-in context sharing: a "Share this
page" checkbox shows the real page title before anything is sent, backed
by real `document.body.innerText` extraction
(`TabManager.extractPageText`) — not available on the standalone Ask
page, which is itself a tab with no other "current page" to share.
Verified beyond typecheck/build with real network calls to a real
third-party API: a `safeStorage` round-trip was confirmed by matching a
set key's real suffix in the returned preview; a chat request sent with
an invalid key against the real OpenAI API returned a genuine HTTP 401
with OpenAI's actual error body, confirming the full path works
end-to-end at zero cost; page-context extraction from a live
`https://example.com` tab returned its real title, URL, and text — all
confirmed via CDP against a live running instance, plus a screenshot of
`kairo://ask` showing real configured values.

## Phase 11 — Polish (0.11.0) — DONE, verified via CDP

See PROJECT_STATE.md and SESSION_LOG.md's "Session 12" for full detail.
An audit phase: all five ROADMAP.md items (startup perf, animation pass,
accessibility audit, error/empty states, keyboard-only pass) were
researched first, and only real, specific gaps were fixed. Two items
needed no code change, verified rather than assumed:
`prefers-reduced-motion: reduce` support already existed globally since
Phase 2 (`global.css`) and already covers every current animation via a
blanket duration override; Project Orbit's `~/Projects` filesystem scan
is already fully lazy (only triggered by opening `kairo://projects`), so
there was no startup-perf lever to pull — real startup timing was
measured anyway via CDP wall-clock timestamps (~340ms CDP-responsive,
~360ms chrome shell visible, ~440–475ms first tab finished loading,
across two runs).

Real fixes: a shared `useDismissableOverlay` hook (`renderer/src/app/
useDismissableOverlay.ts`) now gives all 8 popovers/overlays (Tab
Universe, AI Sidebar, Theme Wheel, Shields, Pulse, Appearance, Mode Edit,
Theme Edit) Escape-to-close, initial focus on open, and focus-return to
the trigger on close — 6 of the 8 previously had no Escape handling
(mouse-only outside-click dismissal), and none returned focus anywhere.
7 icon-only buttons that relied only on a `title` tooltip (or nothing)
for their accessible name now have real `aria-label`s. A real
`did-fail-load` listener in `TabManager` (main frame only, `ERR_ABORTED`
excluded) routes genuine network failures to a new `kairo://load-error`
page showing Chromium's actual error code and description with "Go Home"
and "Retry" actions, replacing Chromium's default interstitial. A real
unhandled-promise-rejection gap in `AIChatPanel.saveSettings()` was
fixed.

Verified beyond typecheck/build: navigating to a genuinely unresolvable
domain produced a real `ERR_NAME_NOT_RESOLVED` (code -105) and landed on
`kairo://load-error` with that exact code/description/URL, confirmed in
both the address bar and the page's own rendered text; opening the
Shields popover, clicking it open, and dispatching a real `Escape`
keydown closed it and returned focus to the exact trigger button element,
confirmed via `document.activeElement` — all against a live running
instance over CDP, not assumed from reading the code.

## Phase 12 — Launch (1.0.0) — DONE, with one documented exception

See PROJECT_STATE.md and SESSION_LOG.md's "Session 13" for full detail.
The final ROADMAP.md phase. A real app icon (`build/icon.icns`) was
generated — not sourced from a stock asset — via a Pillow script drawing
a rounded-square dark tile in Kairo's actual `--kairo-bg`/`--kairo-surface`
tones with a bold "K" mark in the real accent color (`#7C9CFF`), rendered
at 1024×1024 and assembled into a proper `.icns` via macOS's `iconutil`.
A real `electron-builder` "build" config was added to `package.json`
(`appId`, `productName`, arm64 `dmg` target, `asarUnpack` for
`better-sqlite3`'s native binary). `pnpm dist:mac` was verified end to
end, not just run once and assumed working: the resulting `.dmg` was
mounted via `hdiutil attach` with every checksum verified, and the
unpacked `.app` was launched directly and driven over CDP — confirming
`window.kairo` is present and, critically, that `better-sqlite3` actually
loads correctly from inside the packaged asar archive (real settings, all
14 real seeded themes, and real tab creation all worked against the
packaged build, not just `pnpm dev`). README.md and DEPLOYMENT.md were
rewritten to match this verified reality.

**One item was not achievable and is documented as such rather than
faked:** real code signing. `security find-identity -v -p codesigning`
reports zero valid identities on this machine, so the packaged app is
ad-hoc signed only — `codesign -dv` confirms `Signature=adhoc`,
`TeamIdentifier=not set`, and `spctl --assess --type execute` fails
against it. This was surfaced to the user directly (real Apple Developer
credentials are required and none exist here) rather than silently
shipping an unsigned build mislabeled as complete; they chose to proceed
with a real, honestly-labeled ad-hoc build. See DEPLOYMENT.md for exactly
what real notarization would additionally require.

## 1.1.0 — Hardening — DONE, verified via CDP

See PROJECT_STATE.md and SESSION_LOG.md's "Session 14" for full detail.
Post-ROADMAP.md work, requested by the user after 1.0.0 shipped: a real
ESLint config (`.eslintrc.cjs`) — `pnpm lint` went from unable to run at
all to running clean, after fixing 9 real errors it found. A real vitest
suite (`vitest.config.ts`, 18 tests, `test/mocks/electron.ts` for
importing Electron-adjacent main-process modules under plain Node) —
`pnpm test` went from zero coverage to real tests of the navigation
protocol allowlist, tracker-domain matching, and the `~/Projects`
path-traversal guard, the last exercised against the real filesystem.
`windowManager.ts`'s macOS-only `titleBarStyle` is now gated behind
`process.platform === 'darwin'`, closing a discrepancy DEPLOYMENT.md had
already flagged. Three real feature completions: Pulse's popover gained
Reload/Close actions on heavy tabs; Ask conversations now persist to
SQLite (`ai_conversations`) with a real history list; Shields gained a
real user-managed "Custom blocked domains" list
(`custom_blocked_domains` table) checked by the same request filter as
the curated list. Verified beyond typecheck/build: adding a genuinely
reachable domain (`wikipedia.org`, not on the curated list) to the custom
blocklist changed a real `fetch()` from resolving to rejecting and back
after removal; the AI-conversation persistence round trip (save → list →
get → delete) was confirmed against real SQLite; a screenshot confirmed
the Shields popover renders the new custom-domains section with a real
persisted entry.

## 1.2.0 — Accessibility — DONE, verified via CDP

See PROJECT_STATE.md and SESSION_LOG.md's "Session 15" for full detail.
Chosen after asking the user which remaining optional item to pursue —
real code signing needs a credential this session doesn't have, real
Windows/Linux support needs platforms this session can't test on, but a
real WCAG contrast audit and screen-reader semantics pass are both
achievable and verifiable here. Light theme's `--kairo-text-faint` and
`--kairo-accent-text` tokens were measurably failing WCAG contrast
(computed via the actual relative-luminance formula, not eyeballed) and
were fixed to clear the same bar dark/oled already met. `AIChatPanel`'s
message transcript gained `role="log"` plus a one-shot,
per-completed-response live region (deliberately not per streamed
chunk — a known screen-reader anti-pattern for AI chat UIs). The AI
settings form's three inputs gained real `<label htmlFor>`/`id`
associations, replacing a bare `<p>` that had no programmatic link to its
input — meaning those inputs previously had no accessible name at all.
Verified beyond reading the JSX: used CDP's `Accessibility` domain
(`Accessibility.getFullAXTree`) against a live `kairo://ask` page to
confirm the real Chromium accessibility tree — what an actual screen
reader consumes — contains the `log`/`status` roles and correctly-named
`textbox` nodes.

## Real app install — DONE, verified end-to-end

| Feature | Status | Where |
|---|---|---|
| Installed as a real launchable Mac app | Verified | `/Applications/Kairo.app`, built via `pnpm dist:mac`; launched from a fully clean shell (`env -i`) with real main/GPU/renderer/network processes |
| Keyboard-shortcut launch | Verified, one manual step by design | `~/Library/Services/Open Kairo.workflow` (hand-authored `Info.plist`+`document.wflow`, `plutil -lint` clean, registered via `pbs -flush`, confirmed via a real `automator` invocation); macOS requires the user assign the key combo themselves in System Settings — no API allows scripting that step |

## 1.2.1 — Fix Project Orbit lag — DONE, verified via CDP

| Feature | Status | Where |
|---|---|---|
| Async git info fetching | Verified | `main/projects/git.ts` — `execFile`/`promisify` replacing `execFileSync`, 3 calls per project instead of 5 |
| Concurrent project scan | Verified | `main/projects/discovery.ts` `discoverProjects` — `Promise.all` over all project dirs instead of a sequential loop |
| Non-blocking `ProjectsGetAll`/rescan/dev-server IPC | Verified | `main/projects/service.ts`, `main/ipc/handlers.ts` — all made `async`/`await` |
| Real measured fix | Verified | CDP timing against the live installed app with all 51 real `~/Projects` entries: 447ms fresh scan (non-blocking), 4ms cached re-fetch |

## 1.3.0 — Onboarding tour + backgrounds — DONE, verified via CDP

| Feature | Status | Where |
|---|---|---|
| 8-step spotlight onboarding tour | Verified | `app/OnboardingTour.tsx`, targets real elements via `data-tour` attrs on `URLBar`, `Sidebar` (Project Orbit, Ask), `ModeSwitcher`, `ThemeWheel`, `PulsePopover` |
| Auto-triggers once on first launch | Verified | new `hasSeenOnboarding` setting in `shared/types/storage.ts`, reuses existing settings get/set/onChanged IPC |
| Replayable from Appearance popover | Verified | `AppearancePopover.tsx` "Take the tour" button, plain `window.dispatchEvent`/`addEventListener` custom event (`REPLAY_TOUR_EVENT`) — no new store added |
| Spotlight cutout + settle transition | Verified, confirmed working-as-designed not buggy | `OnboardingTour.css` `box-shadow: 0 0 0 9999px` cutout technique; a time-resolved CDP measurement (10 readings at 150ms intervals) confirmed the ~300ms settle is the existing CSS `transition`, not a positioning bug |
| Background visibility auto-nudge | Verified | `ThemeEditPopover.tsx` `commitBackground` — `surfaceOpacity` nudged `1` → `0.82` only the first time a background is turned on, never overriding a user-customized value; confirmed via a real click on the gradient chip changing the stored theme's `surfaceOpacity` |
| Toolbar/sidebar frosted-glass blur when a background is active | Verified | new `--kairo-backdrop-blur` token (`useThemeSync.ts`, `0px` no-op / `20px` when active) driving `backdrop-filter` in `ChromeShell.css` and `Sidebar.css`; confirmed via computed-style check that it switches to `blur(20px)` on activation |

## 1.3.1 — Fix tour dark-theme readability — DONE, verified via real screenshot

| Feature | Status | Where |
|---|---|---|
| Dim scrim legible against dark theme | Verified | `OnboardingTour.css` `.kairo-tour__dim`/`.kairo-tour__spotlight` — `rgba(0,0,0,0.72)` → `rgba(0,0,0,0.5)`; confirmed via a real `Page.captureScreenshot` before/after, not computed-style checks alone (those all looked "correct" while the bug was still present) |
| Tour card visually distinct from background | Verified | `OnboardingTour.css` `.kairo-tour__card` — `background: var(--kairo-surface-glass)` (translucent) → `var(--kairo-surface-raised)` (solid, matching `AppearancePopover` and every other real popover in the app) |

## 1.3.2 — Fix overlays hidden behind tabs — DONE, mechanism-verified; visual effect unconfirmed

| Feature | Status | Where |
|---|---|---|
| Tab view detach/reattach while a chrome overlay is open | Mechanism verified via CDP (no errors, matches proven `removeChildView`/`addChildView` pattern used for tab switching); **visual on-screen effect not confirmed** — this session's sandboxed `screencapture` proved unreliable for this specific check (see SESSION_LOG.md Session 18) | `tabManager.ts` `setOverlayVisible()`, `tabs:set-overlay-visible` IPC channel |
| Applied to all three full-viewport overlays sharing the bug | Verified by code inspection (identical `position:fixed;inset:0` architecture in all three) | `OnboardingTour.tsx`, `TabUniverse.tsx`, `AISidebar.tsx` |
| `hasSeenOnboarding` persists once the tour is actually dismissed | Verified via CDP: real click on Skip, confirmed surviving a real quit/relaunch | `OnboardingTour.tsx` `finish()`, real profile at `~/Library/Application Support/kairo-browser/kairo.db` |

## 1.3.3 — Fix tutorial re-trigger loop and Theme wheel overflow — DONE, verified via CDP

| Feature | Status | Where |
|---|---|---|
| Tour marks itself seen on trigger, not just on dismiss | Verified | `OnboardingTour.tsx` — write moved into the same effect that decides to show the tour; confirmed the real profile's `hasSeenOnboarding` was still `false` via direct `sqlite3` inspection before the fix |
| Theme wheel popover stays within the viewport | Verified, superseded by 1.3.4 below (had a resize-while-open gap) | `ThemeWheel.tsx` `useLayoutEffect` measuring real `getBoundingClientRect()`/`window.innerHeight`, applied via inline `top`/`bottom`/`maxHeight`/`overflowY`; confirmed via CDP `Emulation.setDeviceMetricsOverride` simulating a short window — panel stays within `[0, innerHeight]` where the old fixed-offset CSS would have overflowed past the top |

## 1.3.4 — Fix Theme wheel resize-while-open case — DONE, verified via CDP

| Feature | Status | Where |
|---|---|---|
| Theme wheel popover repositions live across a resize while open | Verified, superseded by 1.3.5 below (measurement logic removed, no longer needed) | `ThemeWheel.tsx` — `resize` listener added for the panel's open lifetime, reusing the 1.3.3 measurement logic; confirmed via CDP `Emulation.setDeviceMetricsOverride` + a dispatched `resize` event fired *while the panel was already open* — position correctly recomputes and stays within `[0, innerHeight]` |
| Space math hardened against a trigger near/above the window's own top edge | Verified, superseded by 1.3.5 below | `ThemeWheel.tsx` — `spaceAbove`/`spaceBelow` clamped to a minimum of `0`, preventing a nonsensical negative `max-height` |

## 1.3.5 — Fix real root cause of Theme wheel overflow — DONE, verified via CDP

| Feature | Status | Where |
|---|---|---|
| Root cause identified: sidebar `backdrop-filter` creates a containing block for `position: fixed` descendants | Verified | `Sidebar.css` `.kairo-sidebar { backdrop-filter: ... }` (1.3.0) confining any inline `position: fixed` descendant to the sidebar's own box, per the CSS spec |
| Theme wheel overlay renders via a portal, positioned against the real viewport | Verified | `ThemeWheel.tsx` — `createPortal(..., document.body)`; confirmed via CDP that the panel's real `x`/`y` exactly match `(innerWidth - width) / 2` / `(innerHeight - height) / 2` at multiple window sizes, live-resized and freshly opened |
| Same fix applied to two sibling popovers with the identical latent defect | Verified | `ThemeEditPopover.tsx`, `ModeEditPopover.tsx` — both sidebar-nested and `position: fixed`, never previously reported broken but structurally identical; both now portal to `document.body`, confirmed centered via their real edit-button triggers |

## 1.3.6 — Fix Theme wheel hidden behind active tab — DONE, verified via CDP

| Feature | Status | Where |
|---|---|---|
| Theme wheel/Theme editor/Mode editor detach the active tab view while open | Verified | `ThemeWheel.tsx`, `ThemeEditPopover.tsx`, `ModeEditPopover.tsx` — `window.kairo.tabs.setOverlayVisible()`, matching the existing `OnboardingTour`/`TabUniverse`/`AISidebar` call sites from 1.3.2; confirmed via CDP with a real tab navigated to `https://example.com` actively occluding the content region |
| Prop-object-keyed popovers depend on presence, not object identity | Verified | `ThemeEditPopover.tsx`/`ModeEditPopover.tsx` — effect depends on `!!theme`/`!!mode` rather than the object itself, avoiding an over-increment of `TabManager`'s overlay depth counter on every field edit |

## 1.4.0 — Ask configured + real sounds — DONE, verified via CDP

| Feature | Status | Where |
|---|---|---|
| Ask/AI chat works end-to-end with real credentials | Verified | User's real gateway (`api.gariyuuu.com`, model `Yuu no Sekai`) configured via the real Save button and a real message sent/replied through the real chat UI — closes the multi-session "add button" bug report; config persisted in `ai_config` table + macOS Keychain |
| Gateway-specific reasoning flag reduces latency | Verified | `openAICompatibleProvider.ts` — `reasoning: { enabled: false }` sent only when the base URL hostname is `api.gariyuuu.com`, not affecting other OpenAI-compatible providers |
| Custom background images | Verified, already existing — no change | `ThemeEditPopover.tsx` Background → Image, `ThemeBackgroundLayer.tsx`; re-confirmed via CDP with a real image data URL after today's containing-block/portal fixes |
| Real synthesized UI sounds | Verified (mechanism, not audibly) | `renderer/src/app/sounds.ts` — Web Audio API oscillator tones for tab open/close, AI reply, mode switch; gated by new `soundsEnabled` setting, toggle in `AppearancePopover.tsx` |
| Tab sounds fire on every real open/close path, not bulk changes | Verified | `useTabsStore.ts` `onStateChanged` diffs real tab count (`delta === 1`/`-1` only) — confirmed via a real new-tab button click increasing the count with no errors |
| Mode switch has distinct audio feedback | Verified | `useModesStore.ts` `activate()` — one scoped piece of "optimize modes more"; rest of that request left open, flagged for clarification |

### Reference: exactly what activating a mode does

Read directly from `main/ipc/handlers.ts`'s `ModesActivate` handler (not
inferred from the product spec) — this is the authoritative, current
behavior, kept here since the user asked and it's easy to otherwise
mis-describe:

- Creates that mode's workspace lazily on first activation (real,
  independent tab set), and switches to it.
- Sets the app-wide `accent` setting to that mode's accent color.
- Surfaces that mode's `pinnedLinks` in the sidebar.
- Enforces that mode's `blockedDomains` (redirecting to `kairo://blocked`)
  if `distractionBlockingEnabled` is on for it.
- Plays a distinct sound (1.4.0).
- **Does not** change: default search engine (`defaultSearchEngine` is a
  separate, global setting untouched by mode activation), the active
  Prism theme (`themeId`/backgrounds — a fully separate system from mode
  accents), or any AI/other settings.

## 1.4.1 — PNG background presets — DONE, verified via CDP

| Feature | Status | Where |
|---|---|---|
| Six real generated PNG wallpapers, selectable without uploading your own | Verified | `shared/types/builtinBackgrounds.ts` — base64-embedded, generated via Python/Pillow (blurred color-blob gradients), preset grid added to `ThemeEditPopover.tsx`'s Image background section |
| Reuses the existing custom-image storage/rendering path | Verified | Picking a preset calls the same `commitBackground({ type: 'image', imageDataUrl })` a manual upload uses — confirmed via CDP that the theme's stored `background.imageDataUrl` becomes real PNG data (272KB) after clicking a preset, and that activating it applies the real `backdrop-filter: blur(20px)` |

## 1.4.2 — Fix Shields per-request performance bug — DONE, verified via CDP

| Feature | Status | Where |
|---|---|---|
| Custom blocked domain list no longer re-queried from SQLite on every sub-resource request | Verified | `main/storage/customBlocklist.ts` — in-memory cache, populated lazily and invalidated only on real `addCustomBlockedDomain`/`removeCustomBlockedDomain` calls; confirmed both directions still update immediately via CDP |
| Real resource-heavy page loads confirmed fast | Verified | A real Wikipedia article (23+ real sub-resource requests, genuine title/content confirmed via CDP, not an error page) loaded in 147ms with the fix in place |
| Session test-artifact cleanup | Done, one-time | 4 stray tabs, 1 test AI conversation, 2 test history entries removed from the real profile — each confirmed by exact content/timing match before deletion, real user data left untouched |

## Beyond 1.3.0

Every phase in ROADMAP.md's original list is complete, and 1.1.0/1.2.0/
1.2.1/1.3.0 closed the infrastructure gaps plus the highest-value
documented feature, accessibility, and live-usage-reported boundaries that
were achievable to verify in this environment. Remaining work is the
code-signing gap (Phase 12), full popover focus-trapping (deliberately not
built, see Polish's section), a full screen-reader pass beyond the AI
chat/settings surfaces 1.2.0 covered, user-selected-accent-color contrast
(not auto-corrected — only Kairo's own default token was hardened),
smaller scope boundaries documented within each phase's own section
(Prism's tab/sidebar style selectors, Shields' still-curated-not-
comprehensive blocklist, Pulse's lack of historical memory graphs, Ask's
single provider adapter), and the user's still-unresolved "add button"/
"can't add my model" bug report, which could not be reproduced as of
1.3.0 — see PROJECT_STATE.md's "What's NOT done" for the consolidated
list, and TASKS.md for "Also outstanding" gaps that were never
phase-scoped (no real Windows/Linux support; a git remote now exists —
see TASKS.md, corrected 2026-08-17).
