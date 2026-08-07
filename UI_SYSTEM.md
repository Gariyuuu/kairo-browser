# Kairo — UI System

## Theming

CSS custom properties on `:root`, toggled via a `data-theme` attribute
(`root.dataset.theme`), set by `useThemeSync.ts` in every renderer instance.
Four theme values in `KairoSettings.theme`: `dark` (default, no attribute
needed — base `:root` rules), `oled`, `light`, `system` (resolved at runtime
via `window.matchMedia('(prefers-color-scheme: light)')`, live-updated on
`change`).

**Important, verified in code:** the chrome shell and every `kairo://`
internal page are each a **separate renderer/DOM instance** (tabs are
independent `WebContentsView`s, not React-tree children — see
ARCHITECTURE.md), so each one runs its own `useThemeSync()` and has its own
`document.documentElement`. They're kept visually in sync by the main
process broadcasting `settings:changed` to every `WebContents`
(`broadcastSettings` in `browser/broadcast.ts`) whenever the setting
changes anywhere — not by any shared DOM/state.

Tokens live in `src/renderer/src/styles/tokens.css`:

- Surfaces: `--kairo-bg`, `--kairo-surface`, `--kairo-surface-raised`,
  `--kairo-surface-glass`
- Borders: `--kairo-border`, `--kairo-border-strong`
- Text: `--kairo-text`, `--kairo-text-muted`, `--kairo-text-faint`
- Radii: `--kairo-radius-sm/md/lg` (6/10/16px)
- Spacing scale: `--kairo-space-1` through `-8` (4/8/12/16/24/32px)
- Motion: `--kairo-ease` (`cubic-bezier(0.2, 0.8, 0.2, 1)`),
  `--kairo-duration-fast` (120ms), `--kairo-duration` (200ms)
- Fonts: `--kairo-font-sans` (system font stack), `--kairo-font-mono`

## Accent system

`--kairo-accent` is the one token **not** set in `tokens.css`'s `:root`
block for real use — the value there (`#7c9cff`) is only a fallback before
`useThemeSync` runs; the live value is set inline via
`root.style.setProperty('--kairo-accent', settings.accent)` from the user's
chosen accent (`KairoSettings.accent`, one of `ACCENT_PRESETS` in
`shared/types/storage.ts` — 6 presets). Every derived accent shade is
computed from that one value via CSS `color-mix()`, not hardcoded per
preset:

- `--kairo-accent-dim`: `color-mix(in srgb, var(--kairo-accent) 16%, transparent)`
- `--kairo-accent-glow`: `color-mix(in srgb, var(--kairo-accent) 45%, transparent)`
- `--kairo-accent-text`: `color-mix(in srgb, var(--kairo-accent) 82%, white)`
  (dark themes) / `75%, black` (light theme, overridden in the `[data-theme='light']`
  block)

This is why adding a 7th accent preset is a one-line change to
`ACCENT_PRESETS` — no new CSS is needed, the derived shades follow
automatically.

## Layout tokens — a known duplication to be aware of

`--kairo-toolbar-height: 88px` and `--kairo-sidebar-width: 220px` in
`tokens.css` are CSS-side mirrors of `TOOLBAR_HEIGHT_HORIZONTAL` (was
`TOOLBAR_HEIGHT`) and `SIDEBAR_WIDTH_EXPANDED` in
`shared/constants/layout.ts` — the TypeScript constants drive main-process
`WebContentsView` bounds math (`TabManager`), while the CSS custom
properties independently drive the chrome's own layout (`ChromeShell.css`'s
`height: var(--kairo-toolbar-height)`, `Sidebar.css`'s
`width: var(--kairo-sidebar-width)`). `Sidebar.css` even has a comment
noting `--kairo-sidebar-width` must match `SIDEBAR_WIDTH_EXPANDED` by hand.
**These are two independent sources of the same numbers with no shared
constant and no build-time check that they match.** Verified directly: the
uncommitted Phase 5 work split `TOOLBAR_HEIGHT` into
`TOOLBAR_HEIGHT_HORIZONTAL`/`TOOLBAR_HEIGHT_VERTICAL` in the TypeScript
constants for vertical-tab-layout support, but `tokens.css`'s
`--kairo-toolbar-height` was **not** updated and has no vertical-layout
counterpart — so if/when a vertical tab layout renderer UI gets built, this
CSS token needs the same split, or the chrome's own CSS layout will
disagree with where `TabManager` actually places the `WebContentsView`
bounds underneath it.

## Component conventions

- Every chrome component pairs a `.tsx` with a co-located `.css` file of the
  same name (`TabBar.tsx`/`TabBar.css`, `Sidebar.tsx`/`Sidebar.css`, etc.) —
  no CSS-in-JS, no Tailwind, no CSS modules (plain global class names
  scoped by convention/co-location, not by tooling).
- Icons: `lucide-react` (the one UI icon dependency in `package.json`).
- State: local component state + one shared Zustand store
  (`useTabsStore.ts`) for tab state mirrored from main via
  `window.kairo.tabs.onStateChanged`. Settings are not in Zustand — they're
  fetched/subscribed per-component via `window.kairo.settings.get()`/
  `onChanged()` directly (see `useThemeSync.ts`).
- Animation respects `prefers-reduced-motion` per CHANGELOG.md's Phase 2
  description — not independently re-verified pixel-by-pixel in this
  documentation pass (see FEATURES.md).

## Internal pages (`kairo://`)

Each `kairo://<page>` (home, history, bookmarks, downloads, projects, and
their sub-routes) is routed client-side by `InternalRouter.tsx` within a
*single* renderer bundle (the same `out/renderer` build serves all of them,
routed by pathname) — but remember each tab that loads one is still its own
separate `WebContentsView`/process instance (see Theming section above);
"single bundle, many independent runtime instances" is the right mental
model, not "one shared internal-pages app."
