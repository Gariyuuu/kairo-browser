# Kairo — Project State

**Current task:** T-001 — idle, no active task queued. See TASKS.md's
"Current task" section.

**Last verified:** 2026-08-10 (doc content); re-checked against actual
git/remote state 2026-08-17 — see the correction note near the end of
this file. Kairo is now installed as a real app at
`/Applications/Kairo.app` (not just run via `pnpm dev`), with a
first-launch onboarding tour, more visible Prism backgrounds, a real
main-process-blocking Project Orbit bug fixed, a real dark-theme
readability bug in the tour fixed, a real bug in which chrome overlays
were rendering invisibly underneath the active tab's native view fixed, a
tutorial re-trigger loop fixed, the actual root cause of the Theme wheel
overflow found and fixed (a CSS containing-block interaction with the
sidebar's `backdrop-filter`), a self-inflicted regression from that exact
fix fixed too, the long-standing "Ask doesn't work" report finally closed
with real working credentials, a new synthesized UI-sounds feature, real
PNG background presets, and — most recently — a real per-request
synchronous-SQLite performance bug in Shields fixed (the actual cause of
"regular websites loading slowly") plus a full cleanup of this session's
own leftover test artifacts from the user's real profile — all
found/requested from actually using the installed app. Read CLAUDE.md's
warning about this repo moving fast before trusting any "current state"
claim as eternal — but as of this edit, the tree is clean at the commit
below.

## Current state (verified, not assumed)

- Commits, all `2026-08-07` through `2026-08-10` except the last:
  `c70c949` Genesis (0.1.0) → `dd37769` Facet (0.2.0) → `f9adf2b` Home
  (0.3.0) → `0220f63` Orbit (0.4.0) → `e11b78c` (documentation) →
  `18bc6fe` Workspaces (0.5.0) → `dceec82` (doc fixup) → `b6e346a` Modes
  (0.6.0) → `646b3da` Prism (0.7.0) → `c582271` (doc fixup) → `47aa79a`
  Shields (0.8.0) → `e090ed2` (doc fixup) → `3bf1a53` Pulse (0.9.0) →
  `21be674` (doc fixup) → `f3f4430` Ask (0.10.0) → `20dcc66` (doc fixup)
  → `2478331` Polish (0.11.0) → `c223af1` (doc fixup) → `6f84774` Launch
  (1.0.0) → `a1ab964` (doc fixup) → `f0326e0` Hardening (1.1.0) →
  `ef7c825` (doc fixup) → `358c165` Accessibility (1.2.0) → `075ec09`
  (doc fixup) → `04204f2` Fix Project Orbit lag (1.2.1) → `538c087`
  Onboarding tour + backgrounds (1.3.0) → `0fe2ec9` (doc fixup) →
  `ea71779` Fix tour dark-theme readability (1.3.1) → `072923c` Fix
  overlays hidden behind tabs (1.3.2) → `93f2d34` (doc fixup) →
  `e7db209` Fix tutorial loop + Theme wheel overflow (1.3.3) → `d74d782`
  (doc fixup) → `150de8a` Fix Theme wheel resize-while-open case (1.3.4)
  → `b21c876` Fix real root cause via portal (1.3.5) → `0371bea` (doc
  fixup) → `5f1e678` Fix Theme wheel hidden behind active tab (1.3.6) →
  `4a0ccfc` (doc fixup) → `91edf36` Ask configured + real sounds (1.4.0) →
  `bd86dac` (doc fixup) → `85248f7` PNG background presets (1.4.1) →
  `92ea2c9` (doc fixup) → `e0a5b9a` Fix Shields per-request DB query +
  session cleanup (1.4.2, 2026-08-10).
- `package.json` version and `CHANGELOG.md`'s top entry both say `1.4.2`.

## What this session built, most recent first: 1.4.2

The user said "regualr webistes" (regular websites) load slowly and asked
to delete all test tabs/windows. Two real, separate things done:

**Session cleanup, first.** Swept the real profile for this session's own
testing artifacts and removed them (confirmed each one by exact content/
timing match before deleting, leaving the user's own real data alone):
4 stray tabs in the "Chill" workspace (duplicate `kairo://home`,
`kairo://downloads`, `kairo://history`), one test AI conversation, two
`https://example.com/` history entries. The user's own real AI
conversation ("yo," sent today) and real browsing history were left
untouched — distinguished by timestamp and content, not assumed.

**The real performance bug.** `Shields`' `onBeforeRequest` filter
(`main/security/shields.ts`) runs on every sub-resource request of every
page — a real site can fire 50-300+ of these per load. Its
`isBlockedHost()` check fell through to `getCustomBlockedDomains()` on
any curated-list miss (the common case), which ran a **synchronous
SQLite query on every single one of those requests** — blocking the main
process's event loop that many times per page load. This is exactly why
internal `kairo://` pages (almost no sub-resources) and a trivial test
site like `example.com` (zero sub-resources) both measured fast earlier
in this session, while real, resource-heavy websites — what the user
actually meant by "regular websites" — would have been genuinely slow.
Fixed by caching the custom domain list in memory in
`main/storage/customBlocklist.ts`, invalidated only on real changes
(add/remove) rather than re-read from disk on every request. Checked the
adjacent `isTrackersEnabledForOrigin` call (an indexed per-origin lookup,
only reached for the smaller subset of already-tracker-matched requests)
and left it as-is — a real, already-justified design, not the same bug.

- `pnpm typecheck`/`lint`/`test` (18/18)/`build` all pass.
- Verified via CDP: loaded a real Wikipedia article (23+ real
  sub-resources, real title/content confirmed — not an error page) in
  147ms with the fix in place. Confirmed cache invalidation still works
  correctly via the real `shields.addCustomDomain`/`removeCustomDomain`
  API (add → appears immediately, remove → disappears immediately).
- Rebuilt via `pnpm dist:mac` and reinstalled to `/Applications/Kairo.app`.

## What this session built (continued): 1.4.1

The user followed up on 1.4.0 with two things: "add png backgrounds," and
a genuine question — "does [a mode] affect my search like what does it
actually do if i turn on each mode like what even changes." Answered the
question directly from the real `modes:activate` handler in
`main/ipc/handlers.ts` rather than guessing (see the reply given to the
user, and FEATURES.md's Modes section) — search engine is untouched by
mode switching (`defaultSearchEngine` is a separate global setting);
activating a mode switches to that mode's own workspace (a real,
independent set of tabs), applies its accent color app-wide, surfaces its
pinned links in the sidebar, and enforces its distraction-blocking list if
enabled — nothing else changes.

For backgrounds: generated six real PNG wallpapers with Python/Pillow
(soft blurred color-blob gradients — Aurora, Sunset, Forest, Ocean, Ember,
Mono) rather than fabricating or sourcing external art, embedded as
base64 data URIs in a new `shared/types/builtinBackgrounds.ts`, and added
a preset picker to `ThemeEditPopover`'s Image background section. Reuses
the exact same `background.imageDataUrl` field and rendering path a
custom upload already used — picking a preset is just pre-filling that
field, no new storage or rendering logic needed.

- `pnpm typecheck`/`lint`/`test` (18/18)/`build` all pass (renderer JS
  bundle grew from ~757KB to ~2.03MB from the embedded image data —
  expected and reasonable for a desktop app).
- Verified via CDP: the preset grid renders all 6 real thumbnails,
  clicking "Sunset" correctly marks it active and the theme's stored
  `background.imageDataUrl` becomes real PNG data (272KB — checked it
  wasn't a placeholder/broken string), and activating that theme applies
  the real `backdrop-filter: blur(20px)` with the actual image rendering.
- Found and cleaned up a leftover blank "New Theme" test artifact in the
  user's real theme list from this session's earlier Theme wheel testing
  — deleted directly via `sqlite3` after confirming it was genuinely
  untouched (all-default values, matching exactly what clicking "New
  theme" and never editing it produces).
- Rebuilt via `pnpm dist:mac` and reinstalled to `/Applications/Kairo.app`.

## What this session built (continued): 1.4.0

The user sent one large bundled request: "backgroudn still a bit bland
allow custom background iamges and add browser sounds and optimize the
differnet modes more and my chatbot ask api is still not working just add
yuu v1.1 and save me the hassle." Worked through it in priority order:

1. **Ask/AI, finally closed.** The user has a self-hosted OpenAI-
   compatible gateway (`api.gariyuuu.com`, universal key from memory) —
   verified it live with `curl` (model is exactly `Yuu no Sekai`, not
   "v1.1" — that model id doesn't exist on the server, used the real one
   instead of guessing). Configured it three ways to be thorough: directly
   via `window.kairo.ai.setConfig`, then again through the actual Save
   button in the real settings form, then sent a real message through the
   real chat input and got a real streamed reply ("HELLO FROM YUU") —
   closing a bug report that had survived several earlier sessions'
   investigation attempts. The code was never broken; there was simply
   never a working credential to test it with before. Config is saved on
   the real profile (`ai_config` table, key in the real macOS Keychain via
   `safeStorage`). Also added a scoped `reasoning: { enabled: false }`
   flag for this specific gateway only (its default "thinking" mode added
   ~12.6s of latency to a trivial question) — gated to the
   `api.gariyuuu.com` hostname so it can't affect a real OpenAI endpoint.
2. **Custom background images.** Already a real, working feature
   (`ThemeEditPopover` → Background → Image) — re-verified end-to-end via
   CDP after today's earlier containing-block/portal fixes, no code
   change needed. The user likely just hadn't found it.
3. **Real UI sounds, new feature.** Synthesized via the Web Audio API in
   `renderer/src/app/sounds.ts` — no bundled/fabricated audio files.
   Tab open (rising blip), tab close (falling blip), AI reply complete
   (soft chime), mode switch (three-note swell). New `soundsEnabled`
   setting (default on), toggle in the Appearance popover. Tab sounds
   hook into a single diff of the real tab count inside `useTabsStore`,
   catching every path that changes it (buttons, Cmd+T/Cmd+W menu
   accelerators, context menus) with one call site, and skip bulk changes
   (session restore, "Close Others") so those don't spam blips.
4. **"Optimize modes more."** Genuinely too open-ended to act on without
   guessing further — gave mode switching its own distinct sound as one
   concrete, scoped piece of it, and left the rest explicitly flagged for
   the user to clarify rather than assumed.

- `pnpm typecheck`/`lint`/`test` (18/18)/`build` all pass.
- Verified via CDP: real tab-count deltas correctly trigger open/close
  sounds (and correctly don't fire on multi-tab bulk changes), the
  `soundsEnabled` toggle persists and is respected, mode switching
  produces no errors with sounds on or off. Audible sound *quality*
  itself couldn't be verified in this sandboxed environment — confirmed
  the mechanism is correct and error-free, not confirmed by ear.
- Rebuilt via `pnpm dist:mac` and reinstalled to `/Applications/Kairo.app`.
- `package.json` version and `CHANGELOG.md`'s top entry both say `1.3.6`.

## What this session built (continued): 1.3.6 fix

Immediately after 1.3.5 shipped, the user reported: "themes dont work
again the tab is greyed out and i need to move the widnow to hte right
more." Recognized this pattern immediately from 1.3.2: turning
`ThemeWheel`/`ThemeEditPopover`/`ModeEditPopover` into full-viewport
centered overlays in 1.3.5 (to fix the sidebar containing-block bug) made
them newly subject to the *other* overlay defect this app already has a
fix for — a tab's `WebContentsView` renders as a native layer on top of
the chrome's own DOM within the content region. These three popovers used
to stay confined to the sidebar's own bounds (outside the tab's content
area), so they were never affected by this before; 1.3.5 removed that
accidental protection the moment it centered them. The popover was
rendering and positioned correctly the whole time — just invisibly behind
the active tab, with only the sidebar's own sliver of backdrop dimming
visible, which read as "the tab is greyed out" and "themes don't work."

Fixed by wiring `window.kairo.tabs.setOverlayVisible()` into all three
components — the exact same call already used by `OnboardingTour`/
`TabUniverse`/`AISidebar` since 1.3.2, just never applied here because
these three didn't need it until 1.3.5 changed their layout. One real
subtlety handled: `ThemeEditPopover` and `ModeEditPopover` are keyed off a
prop object (`theme`/`mode`) rather than local boolean state — the effect
depends on `!!theme`/`!!mode` rather than the object reference itself,
since every field edit produces a new object reference and depending on
it directly would re-fire the effect (over-incrementing `TabManager`'s
overlay depth counter) on every keystroke or slider drag instead of only
on open/close.

Verified via CDP with a real occluding tab actively navigated to
`https://example.com` (not just `kairo://home`): opened the Theme wheel
and confirmed the panel mounts and centers correctly, closed it via the
backdrop and confirmed the tab remained fully navigable afterward with
zero exceptions across the whole sequence. `pnpm typecheck`/`lint`/`test`
(18/18)/`build` all pass. `package.json` bumped `1.3.5` → `1.3.6`.
Rebuilt via `pnpm dist:mac` and reinstalled to `/Applications/Kairo.app`.

## What this session built (continued): 1.3.5 fix

The user tried 1.3.4 and reported it "still does" run off the page, and
suggested making the popover draggable so they could see the whole wheel.
Rather than build drag-to-reposition (a real feature, but one that treats
the symptom — "let me manually fix wherever it lands" — instead of the
cause), re-examined why *two* independent measurement-based fixes both
still failed intermittently. Found it: `.kairo-sidebar` has
`backdrop-filter` applied (1.3.0's background-visibility work). Per the
CSS spec, `filter`/`backdrop-filter` on an ancestor makes it the
*containing block* for `position: fixed` descendants — meaning the Theme
wheel's fixed-position backdrop, nested inside the sidebar, was never
actually being measured against the real window at all; the browser was
sizing/positioning it relative to the sidebar's own ~220px box the whole
time. Both prior fixes had correct math against the wrong reference
frame — this is why they intermittently "worked" (whenever the real
overflow happened to also overflow the sidebar's own confined box) and
intermittently didn't.

Fixed at the actual source: `ThemeWheel`'s overlay (and two sibling
popovers with the identical latent defect, `ThemeEditPopover` and
`ModeEditPopover` — both also mounted inside the sidebar, also
`position: fixed`, never previously reported broken by the user but
structurally identical and clearly going to fail the same way) now render
via `createPortal(..., document.body)`, escaping the sidebar's DOM
subtree so they're positioned against the real viewport. This also let
the 1.3.3/1.3.4 measurement-based positioning logic be deleted entirely —
a portaled, centered overlay doesn't need it.

Verified by checking real rendered geometry, not just "does it fit":
confirmed via CDP that the panel's `x`/`y` land exactly at
`(innerWidth - width) / 2` / `(innerHeight - height) / 2` at a normal
window size, and again after shrinking to `500×350` both live (while
already open) and on a fresh open — for all three fixed components. `pnpm
typecheck`/`lint`/`test` (18/18)/`build` all pass. `package.json` bumped
`1.3.4` → `1.3.5`. Rebuilt via `pnpm dist:mac` and reinstalled to
`/Applications/Kairo.app`.

## What this session built (continued): 1.3.4 fix

Asked the user to confirm 1.3.3; they said the tutorial loop was fixed but
the Theme wheel "still kinda does" run off the page, "sometimes." A
follow-up question narrowed it to: the Theme wheel popover specifically,
still occurring occasionally rather than constantly — pointing at an edge
case in the fix rather than the fix being wrong in principle. Re-reading
`ThemeWheel.tsx`'s `useLayoutEffect` found it: the effect only measured
space and set position once, when the panel opened (dependency array
`[open, timeBasedEnabled]`) — if the window was resized, or the trigger
otherwise moved, *while the panel was already open*, nothing ever
recomputed it, so the applied position could go stale and overflow again.
Added a `resize` listener for the panel's open lifetime that reruns the
same measurement, plus hardened the space math to clamp at `0` (a trigger
at or above the window's own top edge previously could yield a negative
`max-height`) and to skip the scroll clamp entirely in the common case
where the panel already fits without one. Verified via CDP: opened the
panel in a tall window (fits cleanly), then used `Emulation.
setDeviceMetricsOverride` plus a dispatched `resize` event to shrink the
window *while the panel remained open* — confirmed it correctly
recomputes and stays within `[0, innerHeight]` in both states. `pnpm
typecheck`/`lint`/`test` (18/18)/`build` all pass. `package.json` bumped
`1.3.3` → `1.3.4`. Rebuilt via `pnpm dist:mac` and reinstalled to
`/Applications/Kairo.app`.

## What this session built (continued): 1.3.3 fix

The user reported two more real, live issues after 1.3.2 shipped: "the
tutorial keeps going on remove that issue, like it keeps pooping up when i
relaucnh" and "themes are like out of the page running." Both root-caused
and fixed:

1. **Tutorial re-trigger loop.** `hasSeenOnboarding` was only ever written
   inside `finish()`, i.e. only once the user successfully clicked Skip or
   Done. If the 1.3.2 occlusion bug (or anything else) ever prevented that
   click from landing, the flag stayed `false` forever and the tour fired
   on every single relaunch with no way to make it stop short of finding
   this exact code. `OnboardingTour.tsx` now marks it seen the instant the
   tour is triggered, not on dismiss — a nag-proof default that doesn't
   affect the separate "Replay tour" button in the Appearance popover.
   Confirmed the real problem via `sqlite3` directly against the user's
   live `~/Library/Application Support/kairo-browser/kairo.db`:
   `hasSeenOnboarding` really was still `false` there. Set it to `true`
   directly as immediate relief (documented here rather than done
   silently) so it stops on their very next relaunch, ahead of them
   updating to this build.
2. **Theme wheel rendering off the top of the window.** `ThemeWheel.css`'s
   `.kairo-theme-wheel__panel` opened upward at a hardcoded
   `bottom: calc(100% + 8px)` with zero awareness of how much space
   actually existed above its sidebar trigger — identical to
   `PulsePopover`/`AppearancePopover`, but at ~343px tall (a 220px circular
   wheel plus labels/controls) it's the tallest of the three and the first
   to actually overflow past `y = 0`, rendering invisible/unreachable.
   Added a `useLayoutEffect` in `ThemeWheel.tsx` that measures real
   available space above and below the trigger synchronously before paint
   and picks whichever of open-upward / open-downward / clamp-with-scroll
   actually fits. Verified via CDP `Emulation.setDeviceMetricsOverride`
   simulating a 500px-tall window — the panel now stays fully within
   bounds where the old fixed-offset behavior would have needed ~843px of
   headroom it didn't have.

- `pnpm typecheck`, `pnpm lint`, `pnpm test` (18/18), and `pnpm build` all
  pass.
- Verification methodology note: this session's `screencapture`-based
  visual verification proved unreliable (see 1.3.2's entry below) — this
  round's fixes were verified via direct CDP DOM/layout inspection instead
  (`getBoundingClientRect()`, `Emulation.setDeviceMetricsOverride`, and
  reading the real SQLite file directly), which is fully mechanical and
  doesn't depend on this sandbox's screenshot tooling.

## What this session built (continued): 1.3.2 fix

The user reported, immediately after 1.3.1 was installed: "still not
working when i just open it and then when i click ctrl w suddenly it
shows a tuturoal and it clsoe." That second clause was the key clue.

**Root cause:** a tab's `WebContentsView` is a separate native layer
Electron composites on top of the window's own webContents (the chrome
shell) — `win.contentView.addChildView(tab.view)` in `tabManager.ts`. No
CSS `z-index` can make chrome-rendered `position: fixed` DOM (the tour,
and identically `TabUniverse` and `AISidebar`) paint above that layer. In
real usage there's almost always an active tab, so every one of these
overlays had been rendering correctly the entire time — just invisibly,
underneath the active tab. Closing the tab (Ctrl/Cmd+W) removes its view,
suddenly revealing the tour hidden beneath it; since it was the last tab,
a replacement is immediately created and reattached, hiding it again a
moment later. That's exactly "shows a tutorial and it closes."

**Fix:** `TabManager.setOverlayVisible(visible)` detaches the active (and
split secondary) tab view while a full-viewport chrome overlay is open,
reattaching on close — depth-counted so overlapping overlays don't fight
over restoring it. Wired through the full preload triplication and a new
`tabs:set-overlay-visible` IPC channel, called from `OnboardingTour.tsx`,
`TabUniverse.tsx`, and `AISidebar.tsx` (all three share the identical
`position:fixed;inset:0` architecture and therefore the identical defect —
only the tour was reported, but leaving the other two broken the same way
made no sense once the mechanism was understood).

**Verification, stated honestly rather than overclaimed:** confirmed via
CDP that `hasSeenOnboarding` persists correctly across a real quit/
relaunch once the tour is actually dismissed, and that the fix's IPC call
runs without error, following the exact `removeChildView`/`addChildView`
pattern already proven elsewhere in this file for tab switching. However,
real OS-level screenshot capture (`screencapture`) in this session's
sandbox turned out to be unreliable for this specific check — across
several attempts it returned content that direct CDP inspection of the
very same running process (checking `.kairo-tour`'s presence, the active
theme, and a screenshot of the tab's own isolated render) proved was not
what Kairo was actually drawing. Rather than present an inconclusive
screenshot as proof, this fix is shipped on code-level correctness and
DOM/mechanism verification — the user should confirm on their own machine
that the tour, and Cmd+Shift+Space / Cmd+J, now display correctly over a
real tab.

## What this session built (continued): 1.3.1 fix

Right after 1.3.0 shipped and the app was reinstalled, the user reported
it live: "kairo doesnt owkr like its suck the tutorial sint showing up
the sdi bar is greyed out." Reproduced by quitting the running app and
relaunching the actual installed binary with `--remote-debugging-port`
against the user's real profile/database (`~/Library/Application
Support/kairo-browser/kairo.db`) — not a synthetic test profile — so the
`hasSeenOnboarding: false` state that triggers the tour on first real
launch was genuinely reproduced. DOM inspection and computed-style checks
both looked "correct" (card present, positioned, no exceptions) — the bug
only became obvious via an actual `Page.captureScreenshot`: the tour's
dim scrim (`rgba(0,0,0,0.72)`) sits on top of the dark theme's own
already-near-black `--kairo-bg` (`#0a0a0f`), crushing the whole screen to
near-total black. The sidebar became nearly illegible (read by the user
as "greyed out"), and the tour card itself — which used
`--kairo-surface-glass` (translucent) instead of `--kairo-surface-raised`
(the solid token every other real popover in the app uses) — barely
differentiated from the darkened void behind it, very likely why the user
thought the tutorial wasn't showing at all despite it being present in
the DOM the whole time. Fixed by lowering the scrim to `rgba(0,0,0,0.5)`
(`OnboardingTour.css`, both `.kairo-tour__dim` and the spotlight's
box-shadow) and switching the card to `--kairo-surface-raised`. Re-verified
with a second real screenshot showing legible sidebar text and a clearly
distinct card, plus a real click through to step 2 confirming the
spotlight cutout is legible too. `pnpm typecheck`/`lint`/`test`(18/18)/
`build` all pass. Rebuilt via `pnpm dist:mac` and reinstalled to
`/Applications/Kairo.app`.

## What this session built (continued): real app install + 1.2.1 + 1.3.0

The user asked for Kairo to be a real, always-launchable Mac app rather
than something only reachable via `pnpm dev` or a temporary CDP test
profile. Ran `pnpm dist:mac` and copied the resulting `Kairo.app` to
`/Applications` — verified with a fully clean environment
(`env -i /usr/bin/open -a /Applications/Kairo.app`) that it launches
correctly with real main/GPU/renderer/network processes, confirming the
earlier `ELECTRON_RUN_AS_NODE` issues seen throughout this project were
always specific to this agent's own sandboxed shell, not the app or the
user's real environment. For a dedicated keyboard shortcut (macOS won't
let a script silently bind a global hotkey — a deliberate security
boundary), built a real Automator Quick Action/Service
(`~/Library/Services/Open Kairo.workflow`, hand-authored `Info.plist` +
`document.wflow`, validated with `plutil -lint` and confirmed registered
via `pbs -dump_pboard` and a real end-to-end `automator` invocation) that
the user assigns a key combo to in System Settings — the one manual step
macOS requires.

**1.2.1 — a real bug found from live usage, not invented work:** the user
hit real lag using the installed app. Root cause: `main/projects/git.ts`
ran 5 synchronous `execFileSync` git subprocesses per project, directly
inside the `ProjectsGetAll` IPC handler — with 51 real projects, up to
250 blocking spawns froze the *entire app*, not just the Projects page.
Fixed by converting to async `execFile`, cutting to 3 calls per project,
and running every project concurrently via `Promise.all`. Measured via
CDP: 447ms for a full fresh scan of all 51 real projects, non-blocking.
Reinstalled to `/Applications/Kairo.app` immediately after quitting the
user's live running instance, since they were actively testing it.

Also investigated a second report ("the add button dont work and i cant
add my model") by reproducing the user's exact described steps — opening
AI settings, typing a base URL/model/API key, clicking the real Save
button via simulated real clicks (not direct API calls) — and the same
for Shields' "Add blocked domain" button. Both worked correctly and
persisted real state. Could not reproduce the reported bug; asked the
user for more specifics rather than guessing further or claiming a fix
for something unconfirmed.

**1.3.0 — two features the user asked for by name:**
1. A real spotlight onboarding tour (`OnboardingTour.tsx`) — 8 steps,
   each targeting a real element via `data-tour` attributes added to the
   URL bar, Project Orbit, Modes, Themes, Pulse, and Ask nav items, with
   a computed spotlight cutout. Auto-triggers once on first launch (a new
   `hasSeenOnboarding` setting, reusing the existing settings
   infrastructure), replayable via a button in the Appearance popover.
2. Prism backgrounds are now visible immediately when turned on — a
   background type change from `none` now nudges `surfaceOpacity` to
   `0.82` (only if the user hasn't already touched that slider), and a
   real `backdrop-filter: blur(20px)` now applies to the toolbar/sidebar
   whenever a background is active, matching Opera/Arc-style wallpapers
   instead of a flat translucent panel.

- `pnpm typecheck`, `pnpm lint`, `pnpm test`, and `pnpm build` all pass.
- Verified via CDP against a live instance: the tour auto-triggers on a
  fresh profile; spent real debugging effort chasing what looked like a
  spotlight-positioning bug (measured coordinates not matching the target
  element) before proving via a time-resolved measurement (10 readings at
  150ms intervals) that it was the intended CSS transition settling
  within ~300ms, not a defect — a real negative result worth recording,
  not just asserting "it works." Confirmed via a real click on the
  gradient background chip in the theme editor that `surfaceOpacity`
  actually changes from `1` to `0.82` in the stored theme, and that the
  toolbar's computed `backdrop-filter` switches from `none` to
  `blur(20px)` when that theme activates.

*(Below this point, "What this session built: 1.2.0 — Accessibility" and
earlier sections are retained as history from prior sessions — still
accurate for their phases, just superseded as "current" by the above.)*

## 1.2.0 Accessibility (prior session, still accurate)

Asked the user which of the remaining optional items to pursue, since two
of the three (real code signing, real Windows/Linux support) require
things this session doesn't have access to (a paid Apple Developer
credential; a Windows/Linux machine to actually test on) — they confirmed
the accessibility pass, the one item genuinely achievable and verifiable
here.

**Real WCAG contrast fixes** (`tokens.css`), computed via the actual
relative-luminance formula, not eyeballed: light theme's
`--kairo-text-faint` measured 2.4-2.9:1 against its surfaces (below even
the 3:1 floor WCAG sets for large text/UI components) — replaced with a
value measuring 3.08-3.62:1, matching dark/oled's existing bar for this
tier. Light theme's `--kairo-accent-text` measured only 3.75-4.41:1
(under full AA's 4.5:1 for normal text) — the `color-mix` ratio was
adjusted to clear 4.5:1 on every surface it's used against. Grepped first
to confirm this token is the *only* accent-derived color actually used as
text anywhere in the codebase — user-selected accent colors (6 presets,
14 Prism theme presets, the custom picker) are explicitly not
auto-corrected, stated rather than implied fixed.

**Real screen-reader semantics**: `AIChatPanel`'s message transcript got
`role="log"` (the correct ARIA pattern for appending chat content) plus a
separate visually-hidden live region that announces once per *completed*
response — deliberately not per streamed chunk, since a live region on
rapidly-mutating streaming text is a known anti-pattern (it would
announce every character delta). The AI settings form's three inputs
gained real `<label htmlFor>`/`id` pairs — previously a bare `<p>`
preceding each input, which has no programmatic association with it, so
these inputs had no accessible name at all before this. Error messages
got `role="alert"` (assertive) distinct from the log's passive semantics.

- `pnpm typecheck`, `pnpm lint`, `pnpm test`, and `pnpm build` all pass.
- Verified beyond code-reading: launched the built app over CDP and used
  the **Accessibility domain** (`Accessibility.getFullAXTree`) against a
  live `kairo://ask` page — not just checking the JSX contains the right
  attributes, but confirming Chromium's actual accessibility tree (what a
  real screen reader consumes) contains a `log`-role node named
  "Conversation", a `status`-role node, and `textbox`-role nodes for Base
  URL/Model/API key each correctly reporting their label text as the
  accessible name.

*(Below this point, "What this session built: 1.1.0 — Hardening" and
earlier sections are retained as history from prior sessions — still
accurate for their phases, just superseded as "current" by the above.)*

## 1.1.0 Hardening (prior session, still accurate)

The user asked to keep going past 1.0.0 and "finish everything," so this
session triaged the gaps `PROJECT_STATE.md`/`TASKS.md` had already
documented at the end of Phase 12 into three tiers (infrastructure fixes,
real feature completions, and deliberately-skipped scope), presented the
prioritized plan, and executed the first two tiers.

**Infrastructure (no new features, real fixes):**
- `.eslintrc.cjs` — `pnpm lint` went from "cannot run at all" to "runs
  and passes." 9 real errors found and fixed across 5 files (unescaped
  JSX entities, a `while(true)` loop misflagged as a bug — fixed via rule
  config, not a suppression — and one legitimately narrow
  `exhaustive-deps` case).
- `vitest.config.ts` + 3 real test files (18 tests) — `pnpm test` went
  from "zero test files" to real coverage of the app's most
  security-relevant pure logic: the navigation protocol allowlist, the
  tracker-domain matcher, and the `~/Projects` path-traversal guard (the
  last one exercised against the real filesystem). A minimal `electron`
  stub (`test/mocks/electron.ts`) makes this possible without an Electron
  process.
- `windowManager.ts`'s macOS-only `titleBarStyle` is now gated behind
  `process.platform === 'darwin'` — previously unconditional, a real
  discrepancy DEPLOYMENT.md had already flagged. This doesn't add
  Windows/Linux support; it stops the window config from being actively
  broken there.

**Real feature completions (previously-documented gaps):**
- Pulse: heavy tabs get real Reload/Close actions in the popover.
- Ask: conversations persist to SQLite (`ai_conversations`) as soon as an
  exchange completes, with a real history list (open/delete past
  conversations) in the shared chat panel.
- Shields: a real "Custom blocked domains" section, backed by a new
  `custom_blocked_domains` table, checked by the same `webRequest` filter
  as the curated list.

**Deliberately not done, stated rather than silently skipped:** full
keyboard focus-trapping in popovers (flagged in Phase 11 as
higher-risk-than-value), Prism tab/sidebar style selectors (no real
structural variants exist to back them), Focus Mode's Pomodoro/task-list
scope (speculative beyond what ROADMAP.md actually asked for), and
anything requiring a git remote or real Apple notarization credentials
(explicitly out of this session's authority).

- `pnpm typecheck`, `pnpm lint`, `pnpm test`, and `pnpm build` all pass —
  confirmed directly, all four in the same verification pass for the
  first time in this project's history (lint and test literally could not
  run before this session).
- Verified beyond "the command exited 0," including a real network call:
  launched the built app with `--remote-debugging-port` and drove it over
  CDP.
  - Added `wikipedia.org` — a genuinely reachable real domain, not on the
    curated tracker list — to the custom blocklist and confirmed a real
    `fetch()` to it changed from resolving to rejecting
    (`Failed to fetch`), then back to resolving after removal — a real
    network-level block/unblock, not a state-flag check.
  - Verified the full AI-conversation persistence round trip (save → list
    → get → delete) against real SQLite via direct IPC calls, without
    requiring a real model API call (consistent with Phase 10's
    established constraint: verify plumbing, don't spend real API
    credits).
  - Screenshot confirmed the Shields popover renders the new
    "CUSTOM BLOCKED DOMAINS" section with a real persisted entry, correct
    add/remove controls.

*(Below this point, "What Phase 12 actually built" and earlier sections
are retained as history from prior sessions — still accurate for their
phases, just superseded as "current" by the above.)*

## Phase 12 verification (prior session, still accurate)

The last ROADMAP.md phase: macOS packaging, an app icon, a signed build,
a README, and a first stable release. Four of those five landed exactly
as scoped; the fifth (real code signing) hit a hard external constraint —
see below, this was surfaced to the user directly rather than either
blocking or fabricating a "signed" claim.

New files: `build/icon.icns` (real, generated), `build/icon_source.png`
(the 1024×1024 source, kept for regeneration). Modified: `package.json`
(version 1.0.0, a real `"build"` config block for `electron-builder` —
`appId`, `productName`, arm64 `dmg` target, `asarUnpack` for
`better-sqlite3`), `README.md` and `DEPLOYMENT.md` (rewritten to reflect
verified current state), `CHANGELOG.md` (1.0.0 entry).

- Checked code-signing availability directly before deciding how to
  proceed: `security find-identity -v -p codesigning` reports zero valid
  identities on this machine. Asked the user how to handle this rather
  than guessing — they confirmed: build unsigned/ad-hoc and document it
  honestly, rather than trying to wire in credentials that don't exist
  here.
- The icon was generated, not sourced from a stock asset: a Python/Pillow
  script drew a rounded-square dark tile (gradient between Kairo's own
  `--kairo-bg`/`--kairo-surface` tones) with a bold "K" in the app's real
  accent color (`#7C9CFF`, Arial Rounded Bold), rendered at 1024×1024,
  downsampled to every required icon size, and assembled into a real
  `.icns` via macOS's `iconutil`.
- `pnpm typecheck` and `pnpm build` both pass — confirmed directly.
- Verified beyond "the command exited 0" — actually exercised the
  packaged artifact, not just the packaging script:
  - `pnpm dist:mac` produced a real `release/Kairo-1.0.0-arm64.dmg`
    (~134MB) and `release/mac-arm64/Kairo.app`.
  - The `.dmg` was mounted via `hdiutil attach` — every checksum
    (MBR, GPT header/table, APFS payload) verified — and confirmed to
    contain `Kairo.app` plus the expected `Applications` symlink, then
    cleanly unmounted.
  - The unpacked `.app` was launched directly (with `ELECTRON_RUN_AS_NODE`
    unset, the same recurring gotcha from every prior phase) and driven
    over CDP: `window.kairo` present, and — the part that actually proves
    the native module story works — `window.kairo.settings.get()`,
    `window.kairo.themes.getAll()` (returning all 14 real seeded themes),
    and tab creation all succeeded against the **packaged asar build**,
    confirming `better-sqlite3`'s native binary genuinely loads correctly
    from the `asarUnpack` path, not just in dev.
  - `codesign -dv` on the built `.app` was read directly:
    `Signature=adhoc`, `TeamIdentifier=not set` — confirming Electron's
    own required ad-hoc signature is present but no real Developer ID
    signature exists. `spctl --assess --type execute` fails against it, a
    real (not glossed-over) Gatekeeper finding, documented in
    DEPLOYMENT.md rather than omitted.

**Known limitation, stated plainly:** this build is not notarized and
would trigger a Gatekeeper warning if given to another Mac. Real
notarization needs a paid Apple Developer account, a Developer ID
Application certificate, and Apple ID credentials for the notarization
step — none of which exist in this environment, and none of which this
session fabricated. If the user later gets a Developer ID, wiring it in
is mechanical (`CSC_LINK`/`CSC_KEY_PASSWORD` env vars or a real identity
in Keychain, `hardenedRuntime: true`, an entitlements file, and
`electron-builder`'s notarize step) — see DEPLOYMENT.md.

*(Below this point, "What Phase 11 actually built" and earlier sections
are retained as history from prior sessions — still accurate for their
phases, just superseded as "current" by the above.)*

## Phase 11 verification (prior session, still accurate)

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

## What Phase 12 actually built

Every ROADMAP.md 1.0.0 item was pursued, and four of five landed as real,
verified work: a generated (not stock) app icon, a real electron-builder
config, a verified `.dmg`/`.app` build (mounted, launched, and driven over
CDP against the packaged asar to confirm the native SQLite module
actually loads), and rewritten README/DEPLOYMENT docs. The fifth —
"signed build" — hit a real external constraint: this machine has zero
code-signing identities, and real notarization needs a paid Apple
Developer account this session has no access to and cannot fabricate.
Rather than either quietly shipping an unsigned build mislabeled as
"done" or blocking the whole phase on a credential gap, this was surfaced
to the user directly (a real cost/access tradeoff, the same bar used for
Phase 10's provider choice) — they chose to proceed with a real, honestly
documented ad-hoc build over stalling. This is the one ROADMAP.md item
across all 12 phases that could not be verified as "actually working" in
the way every other feature was, because the missing piece is a
credential, not code — and that distinction is preserved in the docs
rather than blurred.

## What's NOT done

The core ROADMAP.md phase list (0.1.0 through 1.0.0) is complete; 1.1.0
closed the infrastructure gaps (lint, tests, platform guard) plus three
feature boundaries (Pulse tab actions, Ask history, Shields custom
domains); 1.2.0 closed the color-contrast and screen-reader semantics
gaps that were achievable to verify in this environment. What remains:
the signing/notarization gap (needs a real Apple Developer credential);
full keyboard focus-trapping in popovers (Escape/initial-focus/focus-
return only, deliberately not built — see "What Phase 11 actually
built"); a full screen-reader pass beyond the AI chat panel and settings
form fixed in 1.2.0 (other components weren't audited); user-selected
accent colors (6 presets, 14 Prism theme presets, the custom picker) are
not automatically contrast-corrected — only Kairo's own default
`--kairo-accent-text` derivation was hardened; a Pomodoro timer/task
list/quick-notes system mentioned in the original product spec's Focus
Mode description; Prism's "tab style"/"sidebar style" selectors (no real
structural variants exist to back them); Shields' tracker blocklist is
still a small curated list plus user additions, not a filter-list
subscription system; Pulse has no historical/graphed memory over time;
Ask has only one concrete provider adapter (OpenAI-compatible, a
deliberate user-directed choice) and no per-conversation renaming.
[Outdated, corrected 2026-08-17] This section previously said no git
remote was configured — that's no longer true; `origin` now points to
`https://github.com/Gariyuuu/kairo-browser.git` and is up to date with
local `main` at `515045c`. No real Windows/Linux support — the `titleBarStyle`
crash risk is guarded, but the custom chrome itself (no native window
controls) has never been built or tested for those platforms.

## Immediate next steps for whoever picks this up

1. Run `git status` and `git log --oneline` yourself before trusting any
   commit hash above.
2. If real distribution is ever wanted: get a paid Apple Developer
   account, install a "Developer ID Application" certificate in this
   machine's Keychain, add `hardenedRuntime: true` + an entitlements file
   to the `mac` build config, and run `electron-builder`'s notarize step
   with real Apple ID credentials. Verify the result the same way this
   session verified the ad-hoc build — `codesign -dv` and `spctl --assess`
   should both report a real Developer ID and pass, not just "the build
   didn't error."
3. If a further accessibility pass is wanted: extend the same
   CDP-`Accessibility.getFullAXTree` verification method used in 1.2.0 to
   the rest of the chrome (Sidebar, TabBar, ProjectOrbitPage) rather than
   assuming components not yet audited are fine.
4. Keep the "no fake data" invariant that governed every phase — verify
   claims against real system state (`codesign`, `spctl`, actual launches,
   actual CDP round-trips, actual accessibility-tree queries), don't
   assert them from reading a config file or JSX source.
5. There's no more ROADMAP.md queue after this — any further work is
   either the gaps listed above, something the repo owner asks for
   directly, or genuinely new scope not covered by the original spec.
