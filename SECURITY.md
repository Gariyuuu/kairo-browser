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
- API keys for AI providers (Phase 10) are entered by the user and stored
  encrypted via Electron's `safeStorage` (backed by the real macOS
  Keychain) in the `ai_config` table — never hardcoded, never shipped,
  never logged. See "AI (Phase 10)" below for the full model.
- `~/Projects` is treated as read-only. No file inside any discovered project is
  ever written, moved, deleted, or has its git history altered by Kairo.

## Downloads

- Downloads follow normal OS/Chromium security prompts and Gatekeeper behavior.
  Kairo does not suppress or auto-approve download dialogs beyond Chromium's
  own defaults.

## Permissions & Shields (Phase 8)

- `session.setPermissionRequestHandler`/`setPermissionCheckHandler`
  (`main/security/permissions.ts`) resolve a permission in this order: (1) a
  real per-origin override in the `site_permissions` SQLite table, written
  only by an explicit user action in the Shields popover — never anything
  else; (2) failing that, a conservative built-in default that denies
  sensor/device permissions (camera+mic, geolocation, MIDI, HID, serial,
  USB, Bluetooth, screen capture) and allows everything else. No permission
  is ever silently auto-granted based on inferred trust — the override
  table only ever contains what the user explicitly set via the popover.
- Real tracker/ad request blocking (`main/security/shields.ts`) runs on
  `session.defaultSession.webRequest.onBeforeRequest`, against a static,
  hand-curated hostname list (`main/security/blocklist.ts`) — never a
  remotely-fetched or auto-updating list, so there's no supply-chain risk
  from a blocklist source. Only third-party (non-`mainFrame`) requests can
  ever be blocked; the page a user actually navigated to is never touched.
  A per-origin opt-out (`site_shields` table) is checked against the
  *requesting page's* origin before blocking, so disabling it on one site
  can't be confused for a global policy change.
- Both tables are read directly via synchronous `better-sqlite3` calls from
  inside Electron's synchronous permission callbacks and the `webRequest`
  filter — no async round-trip, no in-memory cache to fall out of sync with
  the database.

## AI (Phase 10)

- Exactly one class of backend is supported: any OpenAI-compatible
  `/chat/completions` endpoint, selected by a user-entered base URL
  (`main/ai/openAICompatibleProvider.ts`) — Kairo never calls a hardcoded
  AI provider on the user's behalf, and no request is ever sent without
  the user having typed something into the chat UI first.
- The API key is encrypted with `safeStorage.encryptString` before being
  written to SQLite (`ai_config.api_key_encrypted`, base64 of the
  encrypted buffer) and decrypted only inside
  `main/storage/aiConfig.ts:getAPIKeyForRequest`, which is never exposed
  over IPC — only `getAIConfig()` is, and it returns a masked preview
  (e.g. `sk-...ab12`), never the raw key. The renderer has no code path
  that can retrieve a previously-saved key's full value.
- Context sharing is opt-in per message, not automatic: the "Share this
  page" checkbox in the AI Sidebar must be explicitly checked, and the
  checkbox's own label shows the real page title being shared before
  anything is sent — there's no silent/background context collection.
- The extracted context is the page's real, unmodified visible text
  (`document.body.innerText`, truncated), executed via
  `webContents.executeJavaScript` against the tab's own already-sandboxed
  renderer — never eval'd in the AI Sidebar's own privileged context.

## Reporting

This is a personal single-user project; there's no external disclosure program.
Treat any discovered gap between this document and actual behavior as a bug —
fix the code or correct this document, whichever is true.
