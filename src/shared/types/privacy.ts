/** Electron's own `Permission` union is much larger (pointerLock, fullscreen,
 * openExternal, window-management, storage-access, ...) — these are the ones
 * that make sense as a *manual, visible* per-site toggle; the rest stay on
 * Kairo's existing blanket default (see main/security/permissions.ts). */
export const MANAGED_PERMISSIONS = [
  'media',
  'geolocation',
  'notifications',
  'midi',
  'hid',
  'serial',
  'usb',
  'bluetooth',
  'display-capture'
] as const
export type ManagedPermission = (typeof MANAGED_PERMISSIONS)[number]

export type PermissionState = 'allow' | 'deny'

export interface SiteShieldsSettings {
  origin: string
  trackersEnabled: boolean
  permissions: Partial<Record<ManagedPermission, PermissionState>>
}

export interface ShieldsStats {
  tabId: string
  origin: string | null
  trackersEnabled: boolean
  blockedCount: number
}
