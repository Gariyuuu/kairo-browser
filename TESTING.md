# Kairo — Testing

## Current coverage: zero

Verified directly: `pnpm test` (→ `vitest run`) exits with code 1 and "No
test files found, exiting with code 1". A repo-wide search for
`*.test.*`/`*.spec.*` files (excluding `node_modules`/`out`) returns nothing.
`vitest` is a real devDependency and `test` is a real `package.json` script
— the tooling is present and would work, it's just never been used. This is
true for the entire app, not just the uncommitted Phase 5 work — Phases 1-4
(committed, "verified working" per FEATURES.md) have no automated tests
either. "Verified" throughout these docs means "read the code and/or ran
`typecheck`/`build`/manual reasoning," not "covered by an automated test
suite," because no such suite exists.

## What verification currently means for this project

1. **`pnpm typecheck`** — `tsc --noEmit` against both
   `tsconfig.node.json` (main + preload) and `tsconfig.web.json` (renderer).
   This is the primary correctness signal in this repo today. Passes as of
   the Phase 5 commit. (It failed transiently mid-session while Phase 5 was
   in progress — `preload/tab.ts` had fallen out of sync with an expanded
   `api.ts`/`index.ts` — and that's exactly the kind of gap this check
   exists to catch; it was fixed before committing.)
2. **`pnpm build`** (`electron-vite build`) — confirms all three targets
   (main/preload/renderer) bundle successfully. Does **not** type-check
   (esbuild-based transforms don't enforce TS types the way `tsc` does) —
   confirmed directly during the same Phase 5 typecheck failure above: the
   build still succeeded via `pnpm build` while `pnpm typecheck` failed.
   Don't treat a passing build as equivalent to a passing typecheck.
3. **Manual verification via `pnpm dev`** — running the actual app and
   clicking through it. This is presumably how Phases 1-4 were verified
   (CHANGELOG.md describes concrete outcomes like "37 projects... correctly
   discovered," which implies the app was actually run against the real
   `~/Projects` folder), but there's no artifact (screenshot, recorded
   session, test) proving this in-repo — it's asserted in CHANGELOG.md, not
   independently checked in this documentation pass.

## `pnpm lint` — currently cannot run at all

`eslint . --ext .ts,.tsx` fails immediately with "ESLint couldn't find a
configuration file." `eslint`, `@typescript-eslint/eslint-plugin`,
`@typescript-eslint/parser`, `eslint-plugin-react`,
`eslint-plugin-react-hooks` are all real devDependencies — the config file
itself (`.eslintrc.*` or flat `eslint.config.*`) was never created. This is
a pre-existing gap from Phase 1 (verified: `git log --all -- '.eslintrc*'
'eslint.config*'` returns nothing — no such file has ever existed in this
repo's history), not something introduced later. If picking this project
back up, adding a real ESLint config is probably higher-value than it looks,
since the dependencies + script already imply the intent existed.

## Recommendations if testing gets built out (not yet done — this is guidance, not a plan someone committed to)

- `main/projects/discovery.ts`, `classify.ts`, `git.ts`, `actions.ts` are the
  best first targets for unit tests — they're pure-ish functions
  (filesystem/git reads, no Electron API dependency beyond `node:fs`/
  `node:child_process`) and are the most security-sensitive code in the repo
  (path validation, `.env` presence-only logic). `isValidProjectPath` in
  particular deserves a test guarding against path traversal
  (`../`-style) and symlink edge cases.
- `navigation.ts` (`resolveOmniboxInput`, `isNavigationAllowed`) is pure and
  easy to unit test — no Electron dependency at all.
- `TabManager` (`tabManager.ts`) is the highest-risk, least-tested file in
  the repo by far (526-line uncommitted diff, no tests, complex state
  machine around workspaces/sleep/split) — but it's also the hardest to
  test because it's tightly coupled to `BrowserWindow`/`WebContentsView`
  (real Electron APIs, not easily mocked without an Electron test runner
  like `@playwright/test`'s Electron support or `spectron`-equivalent).
  Nothing in this repo currently sets that up.
