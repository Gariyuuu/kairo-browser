# Kairo — Architecture

## What Kairo is

Kairo is a personal, Chromium-based desktop browser built on Electron. It is not a
wrapper around a URL bar — it's a command center: real browser fundamentals plus a
project-aware home surface, workspaces/modes, and a synchronized theme engine, all
built on one design system.

Kairo does not implement a browser engine. It hosts Chromium via Electron and adds a
fully custom chrome (tabs, toolbar, sidebar, internal pages) on top.

## Process model

Standard Electron three-process split, with strict boundaries:

- **Main process** (`src/main`) — owns windows, tabs (as `WebContentsView`
  instances), local storage (SQLite), downloads, project discovery, git status
  reads, and all filesystem/shell access. Nothing in this process is reachable
  from a loaded webpage.
- **Preload** (`src/preload`) — the only bridge between renderer and main. Exposes
  a narrow, typed `window.kairo` API via `contextBridge`. No Node globals leak to
  the renderer.
- **Renderer** (`src/renderer`) — the browser chrome UI (React). Runs with
  `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`. This is also
  what draws internal pages (`kairo://home`, `kairo://projects`, etc).

Web content the user navigates to is **not** rendered inside the React tree. Each
tab is a Chromium `WebContentsView` attached directly to the `BrowserWindow`'s
`contentView` and positioned under the chrome via `setBounds`. This is the same
approach Arc/Brave use — it keeps arbitrary web content in its own process,
sandboxed, with no access to Kairo's UI layer or Node APIs.

```
BrowserWindow
 └─ contentView
     ├─ chromeView (WebContentsView loading renderer chrome — tabs, toolbar, sidebar)
     └─ tabViews[]  (one WebContentsView per tab; only the active tab is visible/sized,
                      others are moved off-bounds so they keep running but stay hidden)
```

Actually simpler and what Kairo implements: the chrome is the window's own
`webContents` (loaded via `loadFile`/`loadURL` on the `BrowserWindow` itself), and
tab content lives in child `WebContentsView`s layered on top, bounded to the region
below the toolbar. This avoids a second full Chromium process just for chrome.

## Directory layout

```
src/
  main/
    index.ts              app lifecycle, window creation
    browser/
      windowManager.ts    BrowserWindow + chrome bootstrapping
      tabManager.ts        WebContentsView lifecycle, bounds, active-tab swapping
      navigation.ts         will-navigate / permission guards
    ipc/
      handlers.ts           all ipcMain.handle registrations, channel validation
    projects/
      discovery.ts           ~/Projects scanner (read-only)
      git.ts                  git status/branch/remote (read-only, spawns `git`)
      classify.ts             heuristic project categorization
    storage/
      db.ts                   SQLite connection + migrations
      history.ts, bookmarks.ts, sessions.ts, settings.ts
    downloads/
      downloadManager.ts
    security/
      permissions.ts          permission request handler (camera/mic/etc)
  preload/
    index.ts                 contextBridge surface (window.kairo)
  renderer/
    src/
      app/                   App shell, routing between chrome/internal pages
      components/chrome/     TabBar, URLBar, Toolbar, WindowControls
      home/                  New Tab / kairo://home dashboard
      styles/                design tokens, global.css
  shared/
    types/                    types shared across all three processes
    constants/                IPC channel names, default settings
```

## Security posture (see also SECURITY.md)

- `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true` everywhere.
- No `remote` module. No `require` reachable from any loaded page.
- All main↔renderer communication goes through a small set of `ipcMain.handle`
  channels defined in `shared/constants/ipc.ts` and validated on the main side.
- `.env` files are scanned for *presence* during project discovery, never read for
  content. Secret values never reach the renderer.
- Git integration is read-only in Phase 1–4. Any future write action (commit, push)
  requires explicit per-action user confirmation — never automatic.

## State & persistence

Local-first, no account required:

- **SQLite** (`better-sqlite3`, rebuilt for Electron's ABI) — history, bookmarks,
  sessions/tabs, downloads log, project metadata overrides.
- **Zustand** — in-renderer UI state (current theme, active mode, sidebar
  collapsed/expanded), persisted to SQLite settings table via preload bridge, not
  localStorage, so it survives and stays inspectable from main.

## What Phase 1 actually builds

A real, usable browser: frameless window with custom chrome, horizontal tabs,
URL bar with navigation, back/forward/refresh/stop, favicons + titles, new tab,
close tab, keyboard shortcuts, download handling, history logging, bookmarking,
and session restoration on relaunch. The New Tab page is a real (if early)
version of the personalized dashboard, not a placeholder. Project Orbit,
workspaces, modes, and the theme wheel come in later phases per ROADMAP.md —
the directory layout above is already shaped for them.
