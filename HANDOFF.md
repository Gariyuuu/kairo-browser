# Kairo — Handoff

Start here. This file exists because different Claude Code sessions/accounts
pick up this repo cold, with no shared conversation history — the repo
itself, not chat history, is the durable memory. Read in this order:

1. **This file** (HANDOFF.md) — onboarding.
2. **PROJECT_STATE.md** — exact current stopping point. Read the "FINAL
   SNAPSHOT" section at the top first; the rest of that file is a narrative
   of how the state was arrived at, kept for context.
3. **CLAUDE.md** — operating manual, hard rules, gotchas (preload
   duplication, `window.kairo` origin gating, bounds math, path validation).
4. **TASKS.md** — what's done vs. in progress vs. not started.
5. Everything else as needed: ARCHITECTURE.md, SECURITY.md, FILE_MAP.md,
   DATABASE.md, DEPLOYMENT.md, TESTING.md, DECISIONS.md, UI_SYSTEM.md,
   SESSION_LOG.md, CHANGELOG.md, ROADMAP.md, README.md.

## The one thing to internalize before touching anything

**This repo's working tree moves fast and unpredictably.** During the
documentation session that produced this file (2026-08-07), `git status`
was checked five separate times over about 15 minutes, and the set of
uncommitted files grew every single time — starting at 8 changes, ending at
17 modifications + 1 deletion + 8 new source files, plus the build going
from "passes" to "typecheck fails" to "typecheck AND build both fail"
(missing `TabUniverse` component). This wasn't a fluke of that session; it
reflects someone actively developing against this repo in real time. **Run
`git status` and `git diff --stat` yourself, right now, before reading
another word of these docs as gospel about "current state."** Every
"current" claim in these docs is time-stamped, not eternal.

## What this project is

A personal, single-user Electron browser. See README.md for the one-line
pitch, ARCHITECTURE.md for the real design, CLAUDE.md for hard rules.

## What's committed vs. not

Four commits (`c70c949` Genesis, `dd37769` Facet, `f9adf2b` Home, `0220f63`
Orbit) represent Phases 1-4, done and working. Everything since is
uncommitted Phase 5 ("Workspaces") work — see PROJECT_STATE.md for exactly
what that is and its build status at last check. **No git remote is
configured and none should be created without the repo owner's explicit
say-so** — this has never been pushed anywhere.

## What NOT to do without explicit confirmation

- Don't commit the in-progress Phase 5 source changes as if they're
  finished — they weren't, as of the last check (broken build, missing
  component).
- Don't create a git remote or push.
- Don't weaken `contextIsolation`/`nodeIntegration`/`sandbox`, remove the
  `location.protocol === 'kairo:'` gate in `preload/tab.ts`, or skip
  `isValidProjectPath` validation on a new project action — see CLAUDE.md
  rules 1-4.
- Don't write real secret values into any doc in this repo. None exist in
  the codebase as of this documentation pass (verified by scanning tracked
  and untracked files) — keep it that way.

## Prompt for the next Claude Code account

Copy-paste this to start the next session:

```
Read HANDOFF.md, then PROJECT_STATE.md (start with its "FINAL SNAPSHOT"
section), then CLAUDE.md, in this Electron browser project
(~/Projects/kairo-browser).

Before doing anything else:
1. Run `git status` and `git diff --stat` yourself. Do not trust the file
   list in PROJECT_STATE.md without re-checking — this repo's tree moved
   substantially, multiple times, during the documentation session that
   wrote these files, and has likely moved further since.
2. Run `pnpm typecheck` and `pnpm build`. At the last check, both were
   failing: `src/renderer/src/app/ChromeShell.tsx` imports a `TabUniverse`
   component (`@renderer/components/chrome/TabUniverse`) that did not exist
   on disk. Confirm whether that's still true, whether the file has since
   been created, or whether the import was reverted.
3. Figure out the disposition of the uncommitted Phase 5 ("Workspaces")
   work described in PROJECT_STATE.md: is it finished, still in progress,
   or abandoned? If finished (typecheck + build pass, renderer UI actually
   works when run via `pnpm dev`), commit it as its own scoped commit and
   update CHANGELOG.md, ROADMAP.md, TASKS.md, and package.json's version to
   reflect a real 0.5.0 release. If still in progress, leave it uncommitted
   and update PROJECT_STATE.md's snapshot with the current file list and
   build status — don't guess or silently discard anything.
4. Before ending your session: update PROJECT_STATE.md (current stopping
   point), TASKS.md (what moved), and SESSION_LOG.md (dated entry for what
   you did) so the next account can pick this up cold, exactly like you
   just did. This is a hard requirement of how this project is run, not
   optional documentation hygiene.

Do not create a git remote, do not push, and do not commit anything you
haven't personally verified typechecks/builds (or, if you're intentionally
leaving it broken/in-progress, say so explicitly in PROJECT_STATE.md rather
than committing it silently).
```
