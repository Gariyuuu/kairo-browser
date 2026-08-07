# Kairo — Project State

**Last verified:** 2026-08-07, ~07:50 MST, during a documentation pass by a
Claude Code session. Read the warning below before trusting any of this.

## FINAL SNAPSHOT (07:50:18 MST) — supersedes the narrative below where they differ

The rest of this file, including the "8 changes" narrative, was written
starting from the state at session start and updated twice as the tree kept
changing underneath this documentation pass. Between writing that narrative
and finishing this file, **renderer work started landing too**: `git status`
at 07:50:18 MST shows 17 tracked modifications + 1 deletion + 14 untracked
files (8 of them new source files, not counting the 12 new `.md` docs from
this session). This is the authoritative list as of this session ending —
still almost certainly stale by the time anyone reads it, per the warning
below.

```
 M src/main/browser/menu.ts
 M src/main/browser/tabManager.ts
 M src/main/index.ts
 M src/main/ipc/handlers.ts
 M src/main/storage/db.ts
 D src/main/storage/sessions.ts
 M src/preload/api.ts
 M src/preload/index.ts
 M src/preload/tab.ts                              <- now updated (was out of sync earlier this session)
 M src/renderer/src/app/ChromeShell.tsx             <- renderer work now started
 M src/renderer/src/components/chrome/Sidebar.tsx
 M src/renderer/src/components/chrome/TabBar.css
 M src/renderer/src/components/chrome/TabBar.tsx
 M src/shared/constants/ipc.ts
 M src/shared/constants/layout.ts
 M src/shared/types/storage.ts
 M src/shared/types/tabs.ts
?? src/main/storage/workspaces.ts
?? src/renderer/src/app/useLayoutSync.ts            <- new
?? src/renderer/src/app/useWorkspacesStore.ts       <- new
?? src/renderer/src/components/chrome/VerticalTabList.css   <- new
?? src/renderer/src/components/chrome/VerticalTabList.tsx   <- new
?? src/renderer/src/components/chrome/WorkspacePills.css    <- new
?? src/renderer/src/components/chrome/WorkspacePills.tsx    <- new
?? src/shared/types/workspaces.ts
```

**Both `pnpm typecheck` AND `pnpm build` fail at this final snapshot** (an
escalation from earlier in this session, where only typecheck failed):
`ChromeShell.tsx` now imports `@renderer/components/chrome/TabUniverse`,
which does not exist anywhere on disk yet — confirmed via `tsc` (`TS2307:
Cannot find module`) and via `electron-vite build` (`ENOENT`, Rollup can't
resolve the import at all). This is not a subtle bug; the app cannot build
right now. This is exactly what "someone is actively typing new files into
existence while this documentation pass runs" looks like from the outside —
treat it as exactly that, not as a mistake to fix. **This documentation pass
did not create `TabUniverse`, did not touch any of the files in the list
above, and is not the right context to finish this feature** — it was
midstream when this session needed to conclude.

Everything below this point in the file was written slightly earlier in the
session and is kept for the narrative/reasoning it documents (why things
were left uncommitted, what was verified about the state at that point), but
where it conflicts with the snapshot immediately above on file *lists*,
trust the snapshot above.

## IMPORTANT — this snapshot is of a moving target

This repo was under **live, concurrent edits** while this documentation pass
ran (VS Code and its TypeScript server were open against the same files; file
mtimes on `tabManager.ts`, `index.ts`, `menu.ts`, `handlers.ts`,
`preload/api.ts`, `preload/index.ts` were within minutes of "now" at every
check). The set of uncommitted files **grew twice** during this single
documentation session:

1. First `git status` (start of session): 8 changes — `tabManager.ts`,
   `index.ts`, `db.ts`, `sessions.ts` (deleted), `ipc.ts`, `layout.ts`,
   `storage.ts`, `tabs.ts` (7 modified + 1 deleted), plus 2 new untracked
   files (`storage/workspaces.ts`, `types/workspaces.ts`).
2. A few minutes later: `menu.ts` and `ipc/handlers.ts` had also picked up
   changes (Workspace menu items, new IPC handler registrations).
3. A few minutes after that: `preload/api.ts` and `preload/index.ts` had
   also picked up changes (workspace/split/pinning/sleep methods added to
   `window.kairo`).

**Do not treat the file list below as final.** Run `git status` and `git
diff --stat` again before doing anything — the person actively working on
this repo may have continued past where this snapshot ends, and the state
below may already be stale, possibly even further along or in a different
shape.

## What's uncommitted right now (as of the snapshot above)

```
 M src/main/browser/menu.ts
 M src/main/browser/tabManager.ts
 M src/main/index.ts
 M src/main/ipc/handlers.ts
 M src/main/storage/db.ts
 D src/main/storage/sessions.ts
 M src/preload/api.ts
 M src/preload/index.ts
 M src/shared/constants/ipc.ts
 M src/shared/constants/layout.ts
 M src/shared/types/storage.ts
 M src/shared/types/tabs.ts
?? src/main/storage/workspaces.ts
?? src/shared/types/workspaces.ts
```

(Plus the 13 new documentation files this session added — see below; those
were committed separately, see git log.)

### What this uncommitted work actually is

This is **Phase 5 ("Workspaces") from ROADMAP.md, in progress, main-process
and preload side only.** It replaces the old single-tab-list session model
(`storage/sessions.ts`, deleted) with a workspace model: multiple named
workspaces, each with its own tabs, persisted as `workspaces` +
`workspace_tabs` SQLite tables (`storage/db.ts`, `storage/workspaces.ts`
replacing the old `session_tabs` table). `TabManager`
(`main/browser/tabManager.ts`) was substantially rewritten (526-line diff) to
add: workspace CRUD + switching, tab pinning, tab sleeping (idle-timeout
based, `checkIdleSleep`), split view (`openSplit`/`closeSplit`), and vertical
vs. horizontal tab layout (new `TOOLBAR_HEIGHT_VERTICAL` constant). New IPC
channels for all of this were added to `shared/constants/ipc.ts` and wired
into `main/ipc/handlers.ts`. A "Workspace" menu (switch/create workspaces,
`Cmd+1`-`Cmd+9`) and a "Tab Universe" shortcut (`Cmd+Shift+Space`) were added
to `main/browser/menu.ts`. `main/index.ts` was updated to persist/restore the
new workspace snapshot instead of the old flat tab list.

### Verified facts about this in-flight work (checked directly, not assumed)

- **`pnpm typecheck` currently FAILS** (as of 07:44 MST): `src/preload/tab.ts`
  has not been updated to match the expanded `KairoApi` type from
  `src/preload/api.ts` / `src/preload/index.ts` — it's missing
  `tabs.getAllAcrossWorkspaces`, `tabs.setPinned`, `tabs.sleep`,
  `tabs.openSplit`, `tabs.closeSplit`, `tabs.getSplitState`,
  `tabs.onSplitStateChanged`, the entire `workspaces` namespace, and
  `shortcuts.onToggleTabUniverse`. This is exactly the kind of desync
  CLAUDE.md warns about (preload files are hand-duplicated, not shared) —
  it looks like the in-progress edit simply hadn't reached `tab.ts` yet at
  the moment this was checked.
- **`pnpm build` (`electron-vite build`) still succeeds** even with the
  typecheck failure above — the Vite/esbuild production build does not do a
  full type-check pass, so this is not evidence the code is correct, only
  that it transpiles.
- **No renderer code was touched at all** — true when this bullet was
  written (early in this session), confirmed via `git status` at that point.
  **No longer true** — see the FINAL SNAPSHOT section at the top of this
  file: `ChromeShell.tsx`, `Sidebar.tsx`, `TabBar.tsx`/`.css`, and several
  new renderer files (`useWorkspacesStore.ts`, `useLayoutSync.ts`,
  `WorkspacePills.tsx`/`.css`, `VerticalTabList.tsx`/`.css`) landed later in
  the same session, mid-flight and currently broken (missing
  `TabUniverse` import). This bullet is left in place, corrected inline,
  as a real example of how fast this tree moved during one documentation
  pass — don't extrapolate "no renderer work" from anything below this
  point without checking the FINAL SNAPSHOT section first.
- **`pnpm lint` cannot run at all** — no ESLint config file exists in the
  repo (pre-existing gap from Phase 1, not caused by this work).
- **`pnpm test` finds zero test files** — no tests exist for this or any
  other part of the codebase.

### Why this was left uncommitted rather than committed

Per the instructions for this documentation pass: work that's clearly
finished and safe gets its own commit; work that's mid-flight or risky to
assume-finished gets described here instead. This is unambiguously the
latter — it doesn't currently typecheck, has no UI, and was still being
actively edited by someone else while this assessment was being written. It
has **not** been committed. The working tree was left exactly as found.

## What IS committed and solid

Four commits, all on 2026-08-07 (same day — this whole project including
Phases 1-4 was built in one extended session before this documentation pass
started):

| Commit | Phase | Subject |
|---|---|---|
| `c70c949` | 0.1.0 Genesis | Real browser MVP |
| `dd37769` | 0.2.0 Facet | Design system |
| `f9adf2b` | 0.3.0 Home | Modular New Tab dashboard |
| `0220f63` | 0.4.0 Orbit | Project discovery, classification, Command Center |

`package.json` version is `0.4.0`, matching the last commit. `CHANGELOG.md`'s
top entry is `[0.4.0] — Orbit — Unreleased` (a pre-existing minor label
inconsistency — version says 0.4.0, changelog calls it unreleased — not
something this documentation pass changed or was asked to fix).

At the `0220f63` commit (i.e. ignoring everything described above),
`pnpm typecheck`, `pnpm build` both pass; `pnpm lint` and `pnpm test` have the
same pre-existing gaps (no config / no tests) described above — those are not
new problems introduced by the uncommitted work.

## Git remote

**No remote is configured** (`git remote -v` is empty). This repo has never
been pushed anywhere. Per instructions for this documentation pass, no remote
was created — that's the repo owner's call, not something to do
unilaterally.

## What documentation changed in this session

13 canonical docs were created (this file plus CLAUDE.md, TASKS.md,
HANDOFF.md, SESSION_LOG.md, ARCHITECTURE addenda were NOT needed since
ARCHITECTURE.md already existed and was verified accurate, FEATURES.md,
DATABASE.md, DEPLOYMENT.md, TESTING.md, DECISIONS.md, FILE_MAP.md,
README.md, UI_SYSTEM.md). The 4 that already existed (ARCHITECTURE.md,
CHANGELOG.md, ROADMAP.md, SECURITY.md) were read and cross-checked against
the real code; SECURITY.md's claims about Project Orbit's filesystem access
were independently re-verified against `discovery.ts`, `actions.ts`, and
`git.ts` and found accurate. No corrections were needed to any of the 4
pre-existing files.

## Immediate next steps for whoever picks this up

1. Run `git status` and `git diff --stat` yourself — do not trust the file
   list above without re-checking.
2. If the Phase 5 work looks finished from wherever it landed: fix
   `src/preload/tab.ts` to match `api.ts`, confirm `pnpm typecheck` passes,
   build renderer UI for workspaces/split/pinning/sleep/vertical layout (none
   exists yet), then commit as its own Phase 5 commit and update
   CHANGELOG.md/ROADMAP.md/TASKS.md.
3. If it's still mid-flight, leave it uncommitted and update this file's
   snapshot section with the new state.
