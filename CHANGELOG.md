# Changelog

All notable changes to Kairo are documented here. Format loosely follows
[Keep a Changelog](https://keepachangelog.com/); versioning is semantic.

## [0.1.0] — Genesis — Unreleased

### Added
- Electron + electron-vite + React + TypeScript project scaffold.
- Frameless macOS window with custom chrome (`titleBarStyle: hiddenInset`).
- Tab system backed by `WebContentsView`: new tab, close tab, switch tab,
  active-tab bounds management.
- URL bar with smart input (URL vs. search query detection), navigate,
  back/forward/refresh/stop.
- Favicon and page-title sync per tab.
- Core keyboard shortcuts (Cmd+T, Cmd+W, Cmd+L, Cmd+R, Cmd+[, Cmd+], Cmd+Shift+T).
- SQLite-backed local storage: history, bookmarks, sessions/downloads tables.
- Download handling with a basic download list.
- Session restoration (tabs reopen on relaunch).
- Early New Tab dashboard: greeting/clock, command input, quick actions.
- `SECURITY.md`, `ARCHITECTURE.md`, `ROADMAP.md` established.

### Improved
- N/A (first release)

### Fixed
- N/A (first release)
