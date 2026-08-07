# Kairo — Decisions (ADR-style log)

Dated architecture/design decisions. Entries reconstructed after the fact
from code comments, commit diffs, and doc content are marked **(inferred)**
— they weren't captured at decision time, so the reasoning is reconstructed
from evidence, not quoted from a contemporaneous note. Entries written
directly from this documentation pass's own investigation are marked
**(verified — this pass)**.

---

### 2026-08-07 — Host web content via `WebContentsView`, not iframes or `<webview>` **(inferred)**

**Decision:** Each tab is a Chromium `WebContentsView` attached directly to
the `BrowserWindow`'s `contentView`, positioned under the chrome via
`setBounds`, rather than using the deprecated `<webview>` tag or rendering
content inside the React tree via an iframe.

**Why (inferred from ARCHITECTURE.md + code):** Keeps arbitrary web content
in its own Chromium process, fully sandboxed, with zero access to Kairo's UI
layer or Node APIs — the same approach used by Arc/Brave. `<webview>` is
Electron's older, more foot-gun-prone API (historically defaulted to
`nodeIntegration` in some configurations, harder to sandbox correctly); a
same-process iframe wouldn't get real Chromium multi-process isolation.

**Trade-off accepted:** Bounds/inset math must be manually maintained in
`TabManager` (`contentRegion`/`boundsFor`) any time chrome layout changes —
there's no built-in "fit this view around my other DOM elements" behavior.
This is exactly the class of bug CLAUDE.md's rule 5 exists to prevent.

---

### 2026-08-07 — Duplicate preload implementations instead of sharing a module **(verified — this pass)**

**Decision:** `src/preload/index.ts` (chrome shell) and `src/preload/tab.ts`
(every tab, including arbitrary websites) each independently implement
`buildKairoApi()`, importing only `'electron'` at runtime. `src/preload/
api.ts` exists purely as a type-only source of truth (`KairoApi`) — it is
never imported at runtime by either file, only for its type.

**Why (verified directly, both from a code comment in both files and by
confirming the build config):** Electron's sandboxed preload loader
(`sandbox: true`) has a restricted `require()` that can only resolve
`'electron'` and Node builtins, not relative imports. `electron.vite.
config.ts`'s preload build sets `manualChunks: undefined` and
`preserveEntrySignatures: 'strict'` with two independent Rollup entry
points — a shared chunk between them (which Rollup would otherwise extract)
fails at runtime with "module not found", even though it type-checks and
builds fine. This was confirmed by reading the build config, not just
trusting the comment.

**Cost paid in practice:** this exact duplication is what caused the Phase 5
work to fail `pnpm typecheck` mid-session — `api.ts`/`index.ts` were updated
with a bigger `window.kairo` surface before `tab.ts` was, and nothing
enforces the two stay in sync except discipline. The `KairoApi` type-only
import caught it immediately at typecheck time (exactly its job), and it was
fixed before the Phase 5 commit. Confirms the tradeoff is real and worth
paying attention to on every future preload change, not hypothetical.

---

### 2026-08-07 — Gate `window.kairo` behind `location.protocol === 'kairo:'` in the tab preload **(verified — this pass)**

**Decision:** `src/preload/tab.ts` only calls
`contextBridge.exposeInMainWorld('kairo', ...)` inside an
`if (location.protocol === 'kairo:')` check, so regular `http(s)` sites
loaded in a tab get zero `window.kairo` surface.

**Why:** This is the actual security boundary that makes it safe to expose
a fairly broad API (`tabs`, `history`, `bookmarks`, `downloads`, `settings`,
`projects` — including filesystem-touching project actions) at all. Without
this gate, any website the user visits could call
`window.kairo.projects.openTerminal(...)` or similar. Confirmed by reading
the file directly — this is not an assumption carried over from
SECURITY.md, it was independently re-checked against the code in this pass.

---

### 2026-08-07 — Every project-path IPC handler re-validates server-side, never trusts the renderer **(verified — this pass)**

**Decision:** `isValidProjectPath` in `main/projects/actions.ts` (must start
with `${PROJECTS_ROOT}/`, no `..`, must `existsSync`) is called at the top of
every action that touches disk or spawns a process for a project, even
though the renderer only ever sends paths it got from `projects:get-all` in
the first place.

**Why (inferred, but the pattern itself is directly verified in code):**
Defense in depth — the IPC boundary shouldn't be trusted just because the
renderer is "supposed to" only send valid paths. If a bug or a future
compromised renderer sent an arbitrary path, this check is what stops
`shell.openPath`/`execFile`/AppleScript from running against it.

---

### 2026-08-07 — `session_tabs` (flat tab list) replaced by `workspaces`/`workspace_tabs`, no migration **(shipped in the Phase 5 commit)**

**Decision:** Phase 5 drops the `session_tabs` table entirely in favor of a
workspace-scoped model. No migration reads old `session_tabs` rows into the
new tables.

**Consequence, accepted as-is:** anyone with existing `kairo.db` data in
`session_tabs` (i.e. the developer's own local database from Phases 1-4
usage) silently loses their saved session on first launch after this
change — the old table is neither read nor migrated. Verified this is the
actual behavior (not just the plan) via the CDP restart test in
PROJECT_STATE.md: a fresh `kairo.db` restores workspaces/tabs correctly;
this doesn't test the migration-from-old-schema path because there is none.
Accepted for a single-user personal app not yet in real daily use — restart
lands on a default `Home` workspace + a Home tab, low cost. Revisit if this
app ever needs to preserve state across a schema change with real user data
at stake.

---

### 2026-08-07 — Conservative but not zero-trust default permission policy **(verified — this pass)**

**Decision:** `main/security/permissions.ts` denies a specific set of
sensor/device permissions by default (media, geolocation, midi, hid, serial,
usb, bluetooth, display-capture) and allows everything else — meaning things
like `notifications` or `clipboard-read` are allowed for any site by
default, with no per-site UI to change that.

**Why (from the code comment, taken at face value since it matches the
roadmap):** explicitly called out as a placeholder "until Phase 8 (Shields)
adds a real per-site permission UI." This is a real, currently-shipped gap,
not a hypothetical — flagged in SECURITY.md as something worth being
deliberate about if this app is ever used to browse untrusted sites before
Shields lands.
