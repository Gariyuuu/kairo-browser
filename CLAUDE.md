# Kairo — Operating Manual

Read this first, then HANDOFF.md, then PROJECT_STATE.md. This file is
conventions and hard rules; PROJECT_STATE.md is where things actually stand
right now.

## What this project is (one line)

A personal, single-user Electron browser (Chromium via Electron + custom
React chrome) with a project-aware home surface ("Project Orbit") that reads
`~/Projects`. Not shipped, not multi-user, no account system. See
ARCHITECTURE.md for the full design.

## Current task

**T-001 — idle, no active task queued.** [Verified 2026-08-17] See
TASKS.md's "Current task" section.

## Repo facts that are easy to get wrong

- **A remote now exists.** [Outdated claim corrected 2026-08-17] Earlier
  docs in this repo said no remote was configured and nothing had been
  pushed — that's no longer true. `git remote -v` shows `origin` →
  `https://github.com/Gariyuuu/kairo-browser.git`, and `origin/main`
  matches local `main` (verified via `git log --oneline origin/main`).
  Still don't push force, rewrite history, or change the remote without
  the repo owner's explicit say-so.
- **This is a single developer's live working tree**, not a clean CI
  checkout. Expect uncommitted changes at session start. Run `git status`
  and `git diff --stat` before doing anything, every session — do not trust
  a prior session's notes about what's uncommitted; the tree moves. (Verified
  in practice: during the documentation pass on 2026-08-07, the set of
  uncommitted files grew from 8 to 10 between two `git status` calls a few
  minutes apart, while other tooling — VS Code, TS server — was open against
  the same files. Treat any "current state" snapshot in these docs as
  time-stamped, not eternal.)
- **`eslint` has no config file.** `pnpm lint` fails with "ESLint couldn't
  find a configuration file" — this is a pre-existing gap from Phase 1, not
  something introduced by later work. Don't assume lint is passing; it
  cannot currently run at all.
- **No test files exist anywhere in the repo** despite `vitest` being a
  configured dependency and `pnpm test` being a valid script. `pnpm test`
  currently exits 1 with "No test files found." This is a real gap, not a
  passing-empty-suite situation.
- **`pnpm typecheck` and `pnpm build` both pass** as of the last check in
  this documentation pass (2026-08-07) with the working tree exactly as
  described in PROJECT_STATE.md, including the uncommitted changes.

## Rules that exist for a reason — do not change without deliberately reviewing why

1. **Never weaken `contextIsolation`, `nodeIntegration`, or `sandbox`.**
   Both `BrowserWindow` webPreferences (`windowManager.ts`) and every tab's
   `WebContentsView` webPreferences (`tabManager.ts` → `createView`) must
   keep `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`,
   `webSecurity: true`. This is the entire security model for a browser that
   loads arbitrary websites. See SECURITY.md.

2. **`window.kairo` must stay gated by origin in `src/preload/tab.ts`.**
   The chrome preload (`src/preload/index.ts`) exposes the full API
   unconditionally because it only ever attaches to Kairo's own trusted UI.
   The *tab* preload (`src/preload/tab.ts`) attaches to every
   `WebContentsView`, including arbitrary websites the user navigates to —
   it only calls `contextBridge.exposeInMainWorld` inside
   `if (location.protocol === 'kairo:')`. Removing or loosening that check
   would hand privileged IPC access to any website the user visits. This is
   the single most important line in the codebase from a security
   standpoint.

3. **`src/preload/index.ts` and `src/preload/tab.ts` are deliberately
   duplicated, not shared.** Both files independently reimplement
   `buildKairoApi()` with only `electron` imports at runtime (types are
   imported from `./api.ts`, but that import is erased at build time —
   `KairoApi` is a type-only import, zero runtime cost). This is because
   Electron's sandboxed preload loader (`sandbox: true`) can only resolve
   `'electron'` and Node builtins at runtime, not a shared relative import —
   a shared chunk between the two Rollup entry points would build fine but
   fail at runtime with "module not found". This is enforced by
   `electron.vite.config.ts`'s preload build config (`manualChunks:
   undefined`, `preserveEntrySignatures: 'strict'`, two explicit
   `rollupOptions.input` entries). **If you edit the API surface, edit
   `api.ts` (the typed source of truth) and then edit both `index.ts` and
   `tab.ts` to match by hand.** Do not attempt to "fix" the duplication by
   importing one from the other — it will pass `tsc` and fail at runtime,
   and the failure mode (preload silently doesn't load, `window.kairo` is
   `undefined`) is easy to misdiagnose as an IPC bug.

4. **Every project-path IPC handler must re-validate the path server-side.**
   `src/main/projects/actions.ts` exports `isValidProjectPath(path)`
   (must start with `${PROJECTS_ROOT}/`, must not contain `..`, must
   `existsSync`) and every action (`openFolder`, `openInVSCode`,
   `openTerminal`, `launchClaudeCode`, `copyPath`, `copyProjectContext`)
   calls it before touching the filesystem or spawning a process. Never add
   a new project action that trusts a path coming over IPC without this
   check — the renderer is not a trust boundary; assume the IPC argument
   could be anything.

5. **Bounds/inset math in `TabManager` is centralized — don't duplicate it.**
   `contentRegion()` / `boundsFor()` in `src/main/browser/tabManager.ts`
   are the only place tab `WebContentsView` bounds get computed, driven by
   `leftInset` (sidebar width, set via `setLeftInset`) and `topInset`
   (derived from `tabLayout`, via `TOOLBAR_HEIGHT_HORIZONTAL` /
   `TOOLBAR_HEIGHT_VERTICAL` in `shared/constants/layout.ts`). If you add a
   new layout mode or chrome element that changes available space, add it
   here, not as an ad hoc `setBounds` call elsewhere.

6. **`~/Projects` is read-only from Kairo's perspective**, with one
   deliberate, explicit-user-action exception: dev server start/stop
   (`src/main/projects/devServers.ts`), which runs the *project's own*
   `package.json` script (never an arbitrary command) via `spawn(cmd, ['run',
   script], { shell: false })`. No git write commands (`commit`, `push`,
   `reset`, `checkout`) exist anywhere in the codebase. Do not add file
   writes, moves, deletes, or git mutations under `~/Projects` without
   updating SECURITY.md and getting explicit sign-off — this reads other
   real, potentially sensitive projects on disk.

7. **No literal Chrome DevTools Protocol (`webContents.debugger`) usage
   exists in this codebase**, verified by grep across `src/` (checked
   2026-08-07). Prior notes/memory describing "CDP usage" most likely refer
   loosely to hosting Chromium content via `WebContentsView` (which *is*
   Chromium under the hood), not an actual CDP debugger session. If a future
   session adds real CDP usage (e.g. for devtools automation), document it
   explicitly here and in ARCHITECTURE.md/SECURITY.md — don't let the vague
   "CDP" shorthand persist without a concrete referent.

## Conventions

- TypeScript strict, path aliases `@main`, `@preload`, `@renderer`,
  `@shared` (see `tsconfig.json` / `electron.vite.config.ts`).
- IPC channel names are enumerated once in `shared/constants/ipc.ts`
  (`IpcChannel` const object) and referenced by name everywhere in
  main/preload — except the two preload entry files, which inline the
  string literals for the runtime-independence reason in rule 3 above (a
  comment in both files explains this).
- Settings persist through `shared/types/storage.ts`'s `KairoSettings` /
  `DEFAULT_SETTINGS`, stored in SQLite via `main/storage/settings.ts`, pushed
  live to every renderer (chrome + all `kairo://` tabs) via
  `broadcastSettings` in `main/browser/broadcast.ts`.
- No fake/fabricated data anywhere (ROADMAP.md's "ground rules" — e.g. dev
  server "running" badges, port numbers, git branch/status are all read from
  real state, never hardcoded placeholders). Keep this invariant when adding
  features.

## Where to look next

- **PROJECT_STATE.md** — exact current stopping point, what's uncommitted.
- **TASKS.md** — phase-by-phase status and what's queued.
- **ARCHITECTURE.md** — process model, directory layout.
- **SECURITY.md** — the full security model, including Project Orbit's
  filesystem access scope.
- **FILE_MAP.md** — annotated guide to key files, especially preload/IPC.
