import type { Session } from 'electron'

/**
 * Conservative default posture until Phase 8 (Shields) adds a real per-site
 * permission UI: deny sensor/device access outright, allow low-risk UI
 * permissions that most sites expect to just work.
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

export function registerPermissionHandlers(session: Session): void {
  session.setPermissionRequestHandler((_webContents, permission, callback) => {
    callback(!DENIED_BY_DEFAULT.has(permission))
  })

  session.setPermissionCheckHandler((_webContents, permission) => {
    return !DENIED_BY_DEFAULT.has(permission)
  })
}
