# Kairo — Security Model

## Electron hardening (non-negotiable, all windows/views)

- `contextIsolation: true`
- `nodeIntegration: false`
- `sandbox: true`
- `webSecurity: true` (never disabled, including in dev)
- No `enableRemoteModule`, no `remote` module anywhere.
- `preload` is the *only* bridge between a loaded page and privileged
  functionality, and it exposes a narrow, explicit API — not `ipcRenderer`
  itself.

## IPC

- Every channel is enumerated in `shared/constants/ipc.ts`. `ipcMain.handle` is
  used (request/response), not fire-and-forget `send`, except for main→renderer
  push events (tab state, download progress) which carry no privileged payload
  back.
- Handlers validate/sanitize input (e.g. tab IDs must reference a tab the
  requesting window actually owns; file paths for project actions are checked
  against the discovered project root before any `shell`/`child_process` call).
- The preload surface exposed as `window.kairo` never includes raw `fs`, `child_process`,
  or `shell` access — only purpose-built methods (`openInVSCode(projectId)`,
  `revealInFinder(downloadId)`, etc).

## Navigation & content

- `webContents.setWindowOpenHandler` intercepts `window.open`/target=_blank and
  routes them to new Kairo tabs (not raw new Electron windows) or, for
  non-http(s) protocols, denies by default.
- `will-navigate` is guarded: only `http:`, `https:`, `file:` (internal pages),
  and `kairo:` (internal scheme) are allowed to navigate a tab; everything else
  (e.g. an unexpected `javascript:` or unknown custom scheme) is blocked.
- External protocol handoffs (`mailto:`, `vscode:`, etc.) go through
  `shell.openExternal` behind an explicit user action, never automatically.

## Secrets & project data

- Project discovery detects the *presence* of `.env`/`.env.example` files as a
  signal (e.g. "has environment config") but never opens or reads their
  contents, and never displays secret values in any UI.
- Git integration is read-only: branch, status porcelain, remote URL, last
  commit metadata. No write commands (`commit`, `push`, `reset`, `checkout`) are
  ever issued without an explicit, single-purpose user action — none exist yet
  in Phase 1–4.
- API keys for optional AI providers (Phase 10) are entered by the user and
  stored via OS-secure storage (macOS Keychain through `safeStorage`/
  `keytar`-equivalent), never hardcoded, never shipped, never logged.
- `~/Projects` is treated as read-only. No file inside any discovered project is
  ever written, moved, deleted, or has its git history altered by Kairo.

## Downloads

- Downloads follow normal OS/Chromium security prompts and Gatekeeper behavior.
  Kairo does not suppress or auto-approve download dialogs beyond Chromium's
  own defaults.

## Reporting

This is a personal single-user project; there's no external disclosure program.
Treat any discovered gap between this document and actual behavior as a bug —
fix the code or correct this document, whichever is true.
