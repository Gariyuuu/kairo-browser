import type { Session, WebContents } from 'electron'
import { getPermissionOverride } from '@main/storage/siteShields'

/**
 * Conservative default posture for any permission with no explicit per-site
 * override: deny sensor/device access outright, allow low-risk UI
 * permissions that most sites expect to just work. Phase 8 (Shields) layers
 * real per-origin overrides (`site_permissions` table) on top of this via
 * the Shields privacy panel — this set is only the fallback.
 */
const DENIED_BY_DEFAULT = new Set([
  'media',
  'geolocation',
  'midi',
  'midiSysex',
  'hid',
  'serial',
  'usb',
  'bluetooth',
  'display-capture'
])

function originOf(webContents: WebContents | null): string | null {
  if (!webContents) return null
  try {
    return new URL(webContents.getURL()).origin
  } catch {
    return null
  }
}

function resolve(webContents: WebContents | null, permission: string): boolean {
  const origin = originOf(webContents)
  if (origin) {
    const override = getPermissionOverride(origin, permission)
    if (override) return override === 'allow'
  }
  return !DENIED_BY_DEFAULT.has(permission)
}

export function registerPermissionHandlers(session: Session): void {
  session.setPermissionRequestHandler((webContents, permission, callback) => {
    callback(resolve(webContents, permission))
  })

  session.setPermissionCheckHandler((webContents, permission) => {
    return resolve(webContents, permission)
  })
}
