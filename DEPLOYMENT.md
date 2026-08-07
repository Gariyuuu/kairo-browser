# Kairo — Deployment

## Current status: never packaged, never distributed, never deployed publicly

This is a personal desktop app run via `pnpm dev` on the developer's own
machine. There is no CI, no auto-update mechanism, no code signing set up,
and no release has ever been built or distributed. This matches prior
project notes and was verified directly: `out/` (the build output directory)
exists in the working tree from local `pnpm build` runs during this
documentation pass, but there is no `release/` or `dist-electron/` directory
(both are gitignored and, per file inspection, absent) — meaning
`electron-builder` (the packaging step, `pnpm dist:mac`) has not been run in
this repo, or at least not recently enough to leave output. **This has not
been verified by actually running `pnpm dist:mac`** in this pass — that
command was not exercised, since the point of this documentation pass was
docs and understanding the tree, not producing a distributable build.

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

## How to package (never verified in this repo)

```bash
pnpm dist:mac   # electron-vite build && electron-builder --mac
```

Defined in `package.json` but **not exercised during this documentation
pass** and no evidence in the repo (no `release/`ing artifacts, no
`electron-builder.yml`/`electron-builder.json` config file found) that it
has ever been run successfully. There is no `electron-builder` config block
in `package.json` either — electron-builder would run with its defaults
(app id, product name, etc. inferred from `package.json`'s `name`/
`description`/`author`), which is very likely not what you'd want for an
actual signed distributable (no explicit `appId`, no entitlements file for
`hardenedRuntime`/notarization, no icon configured beyond whatever
electron-builder defaults to). Treat "1.0.0 — Launch" (ROADMAP.md) as
requiring real packaging config work, not just running this script.

## Code signing / notarization

Not configured. No Apple Developer ID, no entitlements file, no
notarization script found anywhere in the repo. This means even if
`pnpm dist:mac` were run today, the resulting `.app` would trigger macOS
Gatekeeper warnings and would not be notarized.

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
