# Kairo — Testing

## Current coverage: 18 tests across 3 files, real and passing

As of the 1.1.0 hardening pass, `pnpm test` (→ `vitest run`) runs 18 real
tests across `src/main/browser/navigation.test.ts`,
`src/main/security/blocklist.test.ts`, and
`src/main/projects/actions.test.ts`, all passing. This is not
comprehensive coverage of the app — most of the codebase (React
components, `TabManager`, IPC handlers, anything that needs a live
Electron process) still has no automated tests — but the three files
chosen are exactly the security-relevant, pure-logic functions this
document previously recommended as the best first targets:

- **`isNavigationAllowed`/`resolveOmniboxInput`** (`navigation.test.ts`,
  9 tests) — the protocol allowlist a tab's `WebContentsView` is guarded
  by, and the URL-bar input parser. Pure functions, no Electron
  dependency, straightforward to test exhaustively.
- **`isTrackerHost`** (`blocklist.test.ts`, 4 tests) — the tracker/ad
  domain-matching rule Shields' `webRequest` filter uses, including a
  guard that every entry in the real curated list matches itself (catches
  a future typo silently making an entry unmatchable).
- **`isValidProjectPath`** (`actions.test.ts`, 5 tests) — the
  path-traversal guard every `~/Projects` filesystem action re-validates
  against (CLAUDE.md rule 4). Exercised against the **real filesystem**,
  not mocked: this repo itself (`kairo-browser`) is used as a real,
  guaranteed-to-exist valid path, and real path-traversal strings
  (`../etc/passwd`-style) are checked against the real function.

`vitest.config.ts` defines the same `@main`/`@preload`/`@renderer`/
`@shared` path aliases the app itself uses, plus one addition:
`electron` is aliased to `test/mocks/electron.ts`, a minimal stub
exporting only what's actually needed (`clipboard`, `shell`) so that
`main/projects/actions.ts` — which references those Electron APIs at
module scope — can be imported into a plain Node test process without
requiring a real Electron runtime. Extend that stub only when a new test
file needs another Electron export; don't pre-build a full fake API
surface for hypothetical future tests.

## `pnpm lint` — now runs and passes

`.eslintrc.cjs` (legacy config format, matching the installed `eslint@8`)
was added in the 1.1.0 pass — previously there was no config file at all
and `pnpm lint` failed immediately with "ESLint couldn't find a
configuration file." Real errors it found and that were fixed: 5
`react/no-unescaped-entities` violations (raw `'`/`"` in JSX text),
one `no-constant-condition` false-positive on a `while (true)`
stream-reading loop (fixed via `checkLoops: false` in the rule config,
not by suppressing the warning inline), and one legitimately narrow
`react-hooks/exhaustive-deps` case where an effect intentionally
re-syncs only on a project switching, not on every prop change (a
documented `eslint-disable-next-line`, matching the same pattern already
used in `ThemeEditPopover.tsx`). Zero errors/warnings remain as of this
writing — treat any new lint failure as a real regression, not noise to
suppress.

## What verification means for this project

1. **`pnpm typecheck`** — `tsc --noEmit` against both
   `tsconfig.node.json` (main + preload) and `tsconfig.web.json`
   (renderer). The primary correctness signal for everything outside the
   unit-tested pure logic above.
2. **`pnpm lint`** — now real, see above.
3. **`pnpm test`** — now real for the pure logic described above; still
   zero coverage for React components, `TabManager`, and IPC handlers.
4. **`pnpm build`** (`electron-vite build`) — confirms all three targets
   (main/preload/renderer) bundle successfully. Does **not** type-check
   (esbuild-based transforms don't enforce TS types the way `tsc` does) —
   a passing build is not equivalent to a passing typecheck.
5. **CDP-driven manual verification** — the methodology used for every
   phase since Phase 1: launch the actual built app with
   `--remote-debugging-port`, connect over the Chrome DevTools Protocol,
   and drive real `window.kairo.*` calls against real running state
   (SQLite-backed settings, real network requests, real file operations)
   rather than trusting that code "looks correct." This is how every
   feature in FEATURES.md was actually confirmed working, and it remains
   the primary verification method for anything not covered by the unit
   tests above.

## If testing gets built out further (guidance, not a committed plan)

- **`main/projects/discovery.ts`, `classify.ts`, `git.ts`** are the next
  best targets — pure-ish functions (filesystem/git reads, no Electron
  API dependency beyond `node:fs`/`node:child_process`) that were
  recommended alongside `actions.ts` but not yet covered.
- **`main/security/permissions.ts`'s `resolve()`** and
  **`main/ai/openAICompatibleProvider.ts`'s SSE parsing** are both pure
  enough to unit test (given a mocked `fetch`/`Response` for the latter)
  and are security/correctness-sensitive.
- **`TabManager`** (`tabManager.ts`) remains the highest-risk, least-tested
  file in the repo — a large, complex state machine around workspaces/
  sleep/split — but it's also the hardest to test because it's tightly
  coupled to `BrowserWindow`/`WebContentsView` (real Electron APIs, not
  easily mocked without an Electron-aware test runner like
  `@playwright/test`'s Electron support). Nothing in this repo sets that
  up; the CDP-driven manual verification described above is the current
  substitute.
- React component tests (Testing Library or similar) don't exist at all.
  Given this app's heavy reliance on real IPC round-trips for almost
  everything, CDP-driven verification against a live instance has
  consistently caught more real bugs in this project's history than
  component-level unit tests likely would — that's a judgment call, not
  a rule, and a future session could reasonably decide otherwise.
