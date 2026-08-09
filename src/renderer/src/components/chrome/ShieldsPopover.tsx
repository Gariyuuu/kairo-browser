import { useEffect, useRef, useState } from 'react'
import { Bell, Bluetooth, Camera, Cast, MapPin, Music, Shield, ShieldOff, Usb } from 'lucide-react'
import { MANAGED_PERMISSIONS, type ManagedPermission, type PermissionState } from '@shared/types/privacy'
import { useDismissableOverlay } from '@renderer/app/useDismissableOverlay'
import './ShieldsPopover.css'

const PERMISSION_LABELS: Record<ManagedPermission, string> = {
  media: 'Camera & microphone',
  geolocation: 'Location',
  notifications: 'Notifications',
  midi: 'MIDI devices',
  hid: 'HID devices',
  serial: 'Serial devices',
  usb: 'USB devices',
  bluetooth: 'Bluetooth',
  'display-capture': 'Screen sharing'
}

const PERMISSION_ICONS: Record<ManagedPermission, React.ComponentType<{ size?: number }>> = {
  media: Camera,
  geolocation: MapPin,
  notifications: Bell,
  midi: Music,
  hid: Usb,
  serial: Usb,
  usb: Usb,
  bluetooth: Bluetooth,
  'display-capture': Cast
}

function isInternalOrigin(url: string): boolean {
  return url.startsWith('kairo://') || url.startsWith('file://') || url === ''
}

export function ShieldsPopover({ tabId, url }: { tabId: string | undefined; url: string | undefined }): React.JSX.Element | null {
  const [open, setOpen] = useState(false)
  const [blockedCount, setBlockedCount] = useState(0)
  const [trackersEnabled, setTrackersEnabled] = useState(true)
  const [permissions, setPermissions] = useState<Partial<Record<ManagedPermission, PermissionState>>>({})
  const ref = useRef<HTMLDivElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)

  const origin = url && !isInternalOrigin(url) ? safeOrigin(url) : null

  useEffect(() => {
    if (!tabId || !window.kairo) return
    let cancelled = false
    function poll(): void {
      window.kairo?.shields.getStats(tabId!).then((stats) => {
        if (!cancelled) {
          setBlockedCount(stats.blockedCount)
          setTrackersEnabled(stats.trackersEnabled)
        }
      })
    }
    poll()
    const interval = setInterval(poll, 1000)
    return () => {
      cancelled = true
      clearInterval(interval)
    }
  }, [tabId, url])

  useEffect(() => {
    if (!open || !origin || !window.kairo) return
    window.kairo.shields.getSitePermissions(origin).then(setPermissions)
  }, [open, origin])

  useEffect(() => {
    if (!open) return
    function onPointerDown(e: MouseEvent): void {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    window.addEventListener('mousedown', onPointerDown)
    return () => window.removeEventListener('mousedown', onPointerDown)
  }, [open])

  useDismissableOverlay(open, () => setOpen(false), panelRef)

  if (!origin) return null

  function cyclePermission(permission: ManagedPermission): void {
    const current = permissions[permission] ?? null
    const next: PermissionState | null =
      current === null ? 'allow' : current === 'allow' ? 'deny' : null
    window.kairo?.shields.setSitePermission(origin!, permission, next).then(() => {
      setPermissions((p) => {
        const copy = { ...p }
        if (next === null) delete copy[permission]
        else copy[permission] = next
        return copy
      })
    })
  }

  return (
    <div className="kairo-shields" ref={ref}>
      <button
        className={`kairo-shields__trigger${!trackersEnabled ? ' kairo-shields__trigger--off' : ''}`}
        aria-label="Shields"
        onClick={() => setOpen((v) => !v)}
      >
        {trackersEnabled ? <Shield size={15} /> : <ShieldOff size={15} />}
        {blockedCount > 0 && <span className="kairo-shields__badge">{blockedCount}</span>}
      </button>

      {open && (
        <div className="kairo-shields__panel" ref={panelRef}>
          <p className="kairo-shields__origin">{origin}</p>
          <p className="kairo-shields__count">
            {blockedCount} tracker{blockedCount === 1 ? '' : 's'} blocked on this page
          </p>

          <label className="kairo-shields__toggle">
            <input
              type="checkbox"
              checked={trackersEnabled}
              onChange={(e) => {
                setTrackersEnabled(e.target.checked)
                window.kairo?.shields.setTrackersEnabled(origin!, e.target.checked)
              }}
            />
            Block trackers &amp; ads on this site
          </label>

          <p className="kairo-shields__label">Permissions</p>
          <div className="kairo-shields__permissions">
            {MANAGED_PERMISSIONS.map((permission) => {
              const Icon = PERMISSION_ICONS[permission]
              const state = permissions[permission] ?? null
              return (
                <button
                  key={permission}
                  className={`kairo-shields__perm kairo-shields__perm--${state ?? 'default'}`}
                  onClick={() => cyclePermission(permission)}
                  title="Click to cycle: Ask (default) → Allow → Block"
                >
                  <Icon size={13} />
                  <span>{PERMISSION_LABELS[permission]}</span>
                  <span className="kairo-shields__perm-state">
                    {state === 'allow' ? 'Allow' : state === 'deny' ? 'Block' : 'Ask'}
                  </span>
                </button>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}

function safeOrigin(url: string): string | null {
  try {
    return new URL(url).origin
  } catch {
    return null
  }
}
