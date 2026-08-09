# Kairo — Deployment

## Current status: packaging verified, distribution not set up

As of Phase 12 ("Launch"), `pnpm dist:mac` has been run and its output
directly verified — not just assumed to work because the script exists.
It's still a personal desktop app: no CI, no auto-update, no distribution
channel, and — this matters — **no real Apple code signing**. `security
find-identity -v -p codesigning` on this machine reports zero valid
identities, so the packaged app is ad-hoc signed only (see "Code signing /
notarization" below). It has never been distributed to another machine or
another person.

## How to run it locally (development)

```bash
pnpm install
pnpm dev        # electron-vite dev — hot-reloads renderer, restarts main/preload on change
```

`electron.vite.config.ts` wires three independent build targets (main,
preload, renderer) via `electron-vite`; `pnpm dev` runs all three with the
dev server. Renderer chrome loads from the Vite dev server
(`process.env.ELECTRON_RENDERER_URL`) when `is.dev` is true; `kairo://`
internal pages are served the same way in dev via `internalProtocol.ts`'s
dev-mode branch (proxies to the same dev server URL).

## How to build (production bundle, unpacked)

```bash
pnpm build      # electron-vite build → out/main, out/preload, out/renderer
```

Verified working during this documentation pass (`pnpm build` succeeds,
producing `out/main/index.js`, `out/preload/index.cjs` + `tab.cjs`,
`out/renderer/*`). This does **not** produce a runnable `.app` — it's the
JS/asset bundle electron-builder would then package.

## How to package (verified working, Phase 12)

```bash
pnpm dist:mac   # electron-vite build && electron-builder --mac
```

`package.json` now has a real `"build"` config block (`appId:
com.gariyuu.kairo`, `productName: Kairo`, icon at `build/icon.icns`, output
to `release/`, arm64-only `dmg` target, `asarUnpack` for
`better-sqlite3`'s native binary so the packaged app can still load it from
inside the asar archive). Verified end to end in this pass, not just "the
script ran without erroring":

- `pnpm dist:mac` produces `release/Kairo-<version>-arm64.dmg` (~134MB) and
  the unpacked `release/mac-arm64/Kairo.app`.
- The `.dmg` mounts cleanly via `hdiutil attach` (all checksums verified)
  and contains `Kairo.app` plus the expected `Applications` symlink.
- The unpacked `.app` was launched directly
  (`Contents/MacOS/Kairo --remote-debugging-port=... --user-data-dir=...`,
  with `ELECTRON_RUN_AS_NODE` unset — see the same gotcha in
  HANDOFF.md/CLAUDE.md) and driven over CDP: `window.kairo` is present, the
  preload attached correctly, and — critically — **the native
  `better-sqlite3` module loads correctly from inside the packaged asar**
  (`window.kairo.settings.get()`, `window.kairo.themes.getAll()` returning
  the real 14 seeded themes, and tab creation all worked against the
  packaged build, not just `pnpm dev`).
- `build/icon.icns` is a real, generated `.icns` (not a placeholder/stock
  icon) — a rounded-square dark tile with a "K" mark in Kairo's actual
  accent color (`#7C9CFF`), built via Pillow + macOS's `iconutil` from a
  1024×1024 source (`build/icon_source.png`, kept in the repo for
  regeneration) at all required icon sizes.

## Code signing / notarization

**Ad-hoc signed only — not notarized, not distributable to another Mac
without a Gatekeeper warning.** This was checked directly, not assumed:
`security find-identity -v -p codesigning` reports zero valid identities on
this machine, so `electron-builder` logs "skipped macOS application code
signing" during the build. `codesign -dv` on the resulting `.app` shows
`Signature=adhoc`, `TeamIdentifier=not set` — Electron's own ad-hoc
signature (required for any binary to execute at all on Apple Silicon) is
present, but there's no real Developer ID signature layered on top.
`spctl --assess --type execute` fails against it ("code has no resources
but signature indicates they must be present") — a real Gatekeeper
rejection for full re-signing, though this specific check doesn't block
*locally built, non-quarantined* launches, which is what was verified
above.

Real distribution (sending this `.dmg` to another Mac, or that Mac
downloading it) would trigger a full Gatekeeper "unidentified developer"
block, because there's no `com.apple.quarantine` concern on a locally-built
file but there would be the moment it crosses a network boundary. Getting
past that for real requires: a paid Apple Developer Program membership, a
"Developer ID Application" certificate installed in this machine's
Keychain, `hardenedRuntime: true` + an entitlements file, and running
`electron-builder`'s notarization step (Apple ID + app-specific password or
API key). None of that exists here — this was a deliberate, explicit
decision (asked and confirmed) to ship real, working, verified *local*
packaging infrastructure rather than fabricate a "signed" claim with no
real certificate behind it.

## Environment / secrets

No `.env` file exists in this repo (verified) and none is required to run it
— `pnpm dev`/`pnpm build` need no environment variables. `.gitignore`
already excludes `.env`, `.env.local`, and `*.pem` in case they're added
later (e.g. for a future Phase 10 "Ask" AI provider key, or for code-signing
certs). Nothing in the current codebase reads `process.env` for secrets —
confirmed via grep (only `process.env['ELECTRON_RENDERER_URL']`, a
dev-server URL, not a secret).

## Auto-update

Not implemented. No `electron-updater` dependency, no update server
configured.

## Platforms

macOS only, currently. `titleBarStyle: 'hiddenInset'` in `windowManager.ts`
is macOS-specific and is not branched behind a platform check yet, despite
ROADMAP.md's Phase 1 ground rules claiming "nothing in Phase 1's
architecture is macOS-only beyond `titleBarStyle`, which is branched behind
a platform check" — **this claim in ROADMAP.md was checked against the code
and found not fully accurate**: `windowManager.ts` sets
`titleBarStyle: 'hiddenInset'` and `trafflicLightPosition` unconditionally,
with no `process.platform === 'darwin'` guard found anywhere in that file.
Running this on Windows/Linux today would likely produce a broken or
odd-looking window frame. This is a real, verified discrepancy between
ROADMAP.md's claim and the code — flagged here rather than silently
"fixed" by editing ROADMAP.md's wording, since the actual code behavior is
the more useful fact to preserve.
