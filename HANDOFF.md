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

**This repo's working tree moves fast.** A documentation pass earlier on
2026-08-07 caught Phase 5 ("Workspaces") mid-flight — typecheck broken,
`TabUniverse` component missing, build failing — and documented that state
in detail. By the end of the same day's work, Phase 5 was finished, verified
via CDP against a live running instance (not just typechecked), and
committed. **Neither snapshot is more "true" than the other — they're both
accurate for the moment they were written.** Run `git status` and
`git log --oneline` yourself, right now, before trusting any "current state"
claim in these docs, including this one.

## What this project is

A personal, single-user Electron browser. See README.md for the one-line
pitch, ARCHITECTURE.md for the real design, CLAUDE.md for hard rules.

## What's committed vs. not

Phases 1-6 (`c70c949` Genesis, `dd37769` Facet, `f9adf2b` Home, `0220f63`
Orbit, plus a documentation commit `e11b78c`, then Workspaces, then Modes)
are done, verified, and committed. See PROJECT_STATE.md for exactly what
each phase's verification covered. **No git remote is configured and none
should be created without the repo owner's explicit say-so** — this has
never been pushed anywhere.

## What NOT to do without explicit confirmation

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
Read HANDOFF.md, then PROJECT_STATE.md, then CLAUDE.md, in this Electron
browser project (~/Projects/kairo-browser).

Before doing anything else:
1. Run `git status` and `git log --oneline` yourself. Do not trust any
   commit hash or "current state" claim in these docs without re-checking —
   this repo's tree has moved fast in every session so far.
2. Run `pnpm typecheck` and `pnpm build`. Confirm both pass before assuming
   PROJECT_STATE.md's "verified" claims still hold.
3. Read ROADMAP.md for what the next phase (0.6.0 — Modes, unless something
   has since landed) actually requires.
4. Before ending your session: update PROJECT_STATE.md (current stopping
   point), TASKS.md (what moved), and SESSION_LOG.md (dated entry for what
   you did) so the next account can pick this up cold. This is a hard
   requirement of how this project is run, not optional documentation
   hygiene.

Do not create a git remote, do not push, and do not commit anything you
haven't personally verified typechecks/builds (or, if you're intentionally
leaving it broken/in-progress, say so explicitly in PROJECT_STATE.md rather
than committing it silently).
```
