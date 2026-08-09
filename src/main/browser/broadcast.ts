import { IpcChannel } from '@shared/constants/ipc'
import type { KairoSettings } from '@shared/types/storage'
import type { KairoWindow } from './windowManager'

/**
 * Pushes updated settings to every renderer in the window at once — the
 * chrome shell and every tab (including regular websites; the tab preload
 * only registers a listener for this event when the page is a trusted
 * kairo:// origin, so it's a no-op everywhere else) — so theme/accent
 * changes apply everywhere in one synchronized frame instead of only where
 * the user happened to change the setting.
 */
export function broadcastSettings(kw: KairoWindow, settings: KairoSettings): void {
  if (!kw.win.isDestroyed()) {
    kw.win.webContents.send(IpcChannel.SettingsChanged, settings)
  }
  for (const wc of kw.tabs.allWebContents()) {
    if (!wc.isDestroyed()) wc.send(IpcChannel.SettingsChanged, settings)
  }
}

/** Signal-only (no payload) — listeners re-fetch via projects:get-all. */
export function broadcastProjectsChanged(kw: KairoWindow): void {
  if (!kw.win.isDestroyed()) kw.win.webContents.send(IpcChannel.ProjectsChanged)
  for (const wc of kw.tabs.allWebContents()) {
    if (!wc.isDestroyed()) wc.send(IpcChannel.ProjectsChanged)
  }
}

/** Signal-only (no payload) — listeners re-fetch via modes:get-all. */
export function broadcastModesChanged(kw: KairoWindow): void {
  if (!kw.win.isDestroyed()) kw.win.webContents.send(IpcChannel.ModesChanged)
  for (const wc of kw.tabs.allWebContents()) {
    if (!wc.isDestroyed()) wc.send(IpcChannel.ModesChanged)
  }
}

/** Signal-only (no payload) — listeners re-fetch via themes:get-all. */
export function broadcastThemesChanged(kw: KairoWindow): void {
  if (!kw.win.isDestroyed()) kw.win.webContents.send(IpcChannel.ThemesChanged)
  for (const wc of kw.tabs.allWebContents()) {
    if (!wc.isDestroyed()) wc.send(IpcChannel.ThemesChanged)
  }
}
