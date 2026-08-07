# Kairo — File Map

Annotated guide to key files. Paths relative to repo root.

**Update (2026-08-07, later same day):** every `[UNCOMMITTED]` tag below was
accurate when written but is now stale — the Phase 5 work they describe was
finished, verified, and committed (see PROJECT_STATE.md, SESSION_LOG.md's
"Session 6"). Read `[UNCOMMITTED]` throughout this file as "added in the
Phase 5 commit," not "not yet committed." The file-by-file descriptions
themselves are still accurate; only the commit-status framing is outdated.

## Entry points

- **`src/main/index.ts`** — app lifecycle: creates the window, registers all
  IPC/permission/download handlers, bootstraps tabs on launch
  (`bootstrapTabs`), persists session/workspace snapshot on quit
  (`persistSession`). **[UNCOMMITTED changes]**: now loads/saves a
  `WorkspaceSnapshot` via `storage/workspaces.ts` instead of the old flat
  `SessionTab[]` via `storage/sessions.ts` (deleted).
- **`src/preload/index.ts`** — chrome-shell preload, full `window.kairo`
  API, unconditionally exposed (safe because this preload only ever attaches
  to Kairo's own trusted top-level window). **[UNCOMMITTED]**: expanded with
  `workspaces.*` and new `tabs.*` methods (pinning/sleep/split).
- **`src/preload/tab.ts`** — per-tab preload, attaches to *every*
  `WebContentsView` including arbitrary websites. Same API as `index.ts` but
  gated behind `location.protocol === 'kairo:'`. **This is the file most
  worth reading if you only read one preload/security file** — it's the
  actual boundary between "trusted Kairo page" and "random website." Now
  fully in sync with `api.ts`/`index.ts` (workspaces/pinning/sleep/split
  methods all present) — an earlier documentation pass caught this file
  mid-desync mid-edit; it was finished before the Phase 5 commit landed.
- **`src/preload/api.ts`** — type-only source of truth for `KairoApi`
  (`export type KairoApi = ReturnType<typeof buildKairoApi>`). Never
  imported at runtime by the two files above — only its *type* is. See
  DECISIONS.md for why this split exists.
- **`src/renderer/src/main.tsx`** → **`app/App.tsx`** → **`app/
  ChromeShell.tsx`** — renderer bootstrap → top-level app shell → the actual
  chrome (tab bar, toolbar, sidebar) wrapping an `InternalRouter.tsx` for
  `kairo://` pages.

## Tab/window management (the CDP-adjacent, bounds-sensitive core)

- **`src/main/browser/tabManager.ts`** — the largest, most complex file in
  the repo (526-line uncommitted diff alone). Owns: tab lifecycle, bounds
  math (`contentRegion`/`boundsFor`), **[UNCOMMITTED]** workspace
  CRUD/switching, tab pinning, idle-based tab sleeping (`checkIdleSleep`,
  wakes/sleeps by adding/removing the `WebContentsView` from
  `win.contentView` and closing/recreating `WebContents`), split view. No
  Chrome DevTools Protocol (`webContents.debugger`) usage anywhere in this
  file or the rest of the repo — verified by grep. "CDP" in prior shorthand
  notes most likely refers to this file's Chromium-hosting role via
  `WebContentsView`, not a literal debugger session.
- **`src/main/browser/windowManager.ts`** — creates the single
  `BrowserWindow`, sets the chrome preload, `webPreferences` hardening
  (`contextIsolation`/`nodeIntegration`/`sandbox`/`webSecurity`), main
  window's own `setWindowOpenHandler` (denies + opens externally, unlike
  tabs which open a new Kairo tab — see `navigation.ts` note below).
- **`src/main/browser/navigation.ts`** — pure functions, no Electron
  dependency: `isNavigationAllowed` (protocol allowlist for
  `will-navigate`) and `resolveOmniboxInput` (URL-bar input → navigable
  URL). Good unit-test candidate per TESTING.md.
- **`src/main/browser/menu.ts`** — native application menu, all keyboard
  accelerators live here (not in renderer) so they fire regardless of which
  `WebContentsView` has focus. **[UNCOMMITTED]**: adds a "Workspace" submenu
  and "Tab Universe" (`Cmd+Shift+Space`) shortcut.
  Rebuilds the whole menu (`installApplicationMenu`) on workspace changes to
  refresh the workspace list/radio-check state — worth knowing if menu
  flicker/perf ever becomes a concern with many workspaces.
- **`src/main/browser/broadcast.ts`** — pushes settings/project-change
  events to the chrome window *and* every tab's `WebContents` at once
  (`allWebContents()` from `TabManager`), so theme changes apply everywhere
  synchronously.
- **`src/main/browser/internalProtocol.ts`** — registers and serves the
  custom `kairo://` scheme (privileged, standard+secure) — in dev, proxies
  to the Vite dev server; in production, serves from `out/renderer` via
  `net.fetch(pathToFileURL(...))`.

## IPC

- **`src/shared/constants/ipc.ts`** — single enum-like `IpcChannel` const
  object, the canonical list of every channel name. **[UNCOMMITTED]**:
  ~15 new channels added for workspaces/split/pinning/sleep/Tab Universe.
- **`src/main/ipc/handlers.ts`** — every `ipcMain.handle` registration in
  one file, organized by feature area (Tabs/Workspaces/Window/History/
  Bookmarks/Downloads/Settings/Shell/Projects). **[UNCOMMITTED]**: new
  handlers for all the new Workspace/Tabs channels, already wired to
  `TabManager` methods.

## Project Orbit (security-relevant — reads other real projects on disk)

- **`src/main/projects/discovery.ts`** — the actual filesystem scanner.
  `PROJECTS_ROOT = join(homedir(), 'Projects')`. `discoverProjects()` reads
  only top-level directory entries (not recursive), skips dotfiles,
  requires `hasProjectManifest` (package.json/.git/requirements.txt/
  pyproject.toml/Cargo.toml) to count as a project. `buildProjectInfo` reads
  `package.json` content (name/description/keywords/scripts/deps), first
  README line (truncated 220 chars), and boolean presence checks for
  `.env`/`.env.example`/`.env.local` — **never reads `.env` file contents**.
  `getFullReadme` (full README text, used by the Command Center) re-checks
  the path is under `PROJECTS_ROOT` before reading.
- **`src/main/projects/actions.ts`** — every action here calls
  `isValidProjectPath` first (see DECISIONS.md). `copyProjectContext`
  builds a plaintext summary for pasting into Claude Code —
  **deliberately excludes `.env` content and secret values**, confirmed by
  reading the implementation (only name/path/category/framework/languages/
  status/branch/modified-count/readme-summary/script-names/recent-commit-
  messages).
- **`src/main/projects/git.ts`** — read-only `git` subcommands only
  (`branch --show-current`, `status --porcelain`, `remote get-url origin`,
  `log`). No write commands (`commit`/`push`/`reset`/`checkout`) exist
  anywhere in this file or the rest of the repo — verified by grep.
- **`src/main/projects/devServers.ts`** — the one place Kairo spawns
  arbitrary code from a scanned project: `spawn(cmd, ['run', script], {
  cwd: projectPath, shell: false })`, where `script` comes from the
  project's *own* `package.json` scripts (never a free-form command) and is
  only triggered by an explicit user click (`ProjectsStartDevServer` IPC
  handler). `shell: false` avoids shell-metacharacter injection.
- **`src/main/projects/classify.ts`** — heuristic categorization, no
  filesystem/process side effects (pure-ish, given a `pkg`/`dir`/`name`).

## Storage

- **`src/main/storage/db.ts`** — schema + connection. See DATABASE.md.
- **`src/main/storage/workspaces.ts`** **[UNCOMMITTED, new file]** —
  `loadWorkspaceSnapshot`/`saveWorkspaceSnapshot`, replace-all transaction
  (deletes and reinserts every workspace/tab row on save — not incremental).
- **`src/main/storage/sessions.ts`** **[UNCOMMITTED — deleted]** — the old
  flat-list session persistence this replaces.
- **`src/main/storage/settings.ts`**, **`history.ts`**, **`bookmarks.ts`**,
  **`downloads.ts`**, **`projectOverrides.ts`** — one module per table,
  straightforward CRUD.

## Renderer (chrome UI)

- **`src/renderer/src/app/`** — shell, tab store (`useTabsStore.ts`,
  Zustand), theme sync (`useThemeSync.ts`), keyboard shortcut hook
  (`useKeyboardShortcuts.ts` — only handles URL-bar-focus; everything else
  is a native menu accelerator, see `menu.ts` above).
- **`src/renderer/src/components/chrome/`** — `TabBar`, `Toolbar`,
  `URLBar`, `Sidebar`, `AppearancePopover`, `ContextMenu`. Early in this
  documentation pass, no components here referenced the uncommitted Phase 5
  API surface; by the end of the same session, `Sidebar.tsx`/`TabBar.tsx`/
  `.css` had been modified and new `WorkspacePills.tsx`/`.css` and
  `VerticalTabList.tsx`/`.css` components had appeared — see
  PROJECT_STATE.md's "FINAL SNAPSHOT" section for the current list, since
  this changed live during the writing of this file.
- **`src/renderer/src/home/`** — New Tab page + widget system
  (`widgets/registry.ts`, `RecentWidget`, `FavoritesWidget`,
  `DownloadsWidget`, `WidgetShell`).
- **`src/renderer/src/projects/`** — Project Orbit UI: `ProjectOrbitPage`,
  `ProjectCard`, `ProjectCommandCenter` + `tabs/` (7 tabs).
- **`src/renderer/src/internal/`** — other `kairo://` pages: History,
  Bookmarks, Downloads, NotFound.
- **`src/renderer/src/env.d.ts`** — declares `window.kairo?: KairoApi`
  globally (optional, since non-`kairo://` pages get `undefined`).

## Shared

- **`src/shared/types/`** — types shared across all three processes:
  `tabs.ts`, `storage.ts`, `projects.ts`, and **[UNCOMMITTED, new]**
  `workspaces.ts` (`WorkspaceInfo`, `SplitState`).
- **`src/shared/constants/`** — `ipc.ts` (channel names), `layout.ts`
  (sidebar widths, toolbar heights — **[UNCOMMITTED]**: split into
  `TOOLBAR_HEIGHT_HORIZONTAL`/`TOOLBAR_HEIGHT_VERTICAL` + new `SPLIT_GAP`).

## Build config

- **`electron.vite.config.ts`** — the file that enforces the preload
  duplication pattern (see DECISIONS.md). Read this before "simplifying"
  the preload files.
- **`tsconfig.json`** / **`tsconfig.node.json`** / **`tsconfig.web.json`** —
  split node (main+preload) vs. web (renderer) type-checking, matching
  `pnpm typecheck`'s two-`tsc`-invocation script.
