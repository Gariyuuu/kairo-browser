import { webContents, type Session } from 'electron'
import { hostMatchesDomain, isTrackerHost } from './blocklist'
import { isTrackersEnabledForOrigin } from '@main/storage/siteShields'
import { getCustomBlockedDomains } from '@main/storage/customBlocklist'
import type { TabManager } from '@main/browser/tabManager'

function safeOrigin(url: string): string | null {
  try {
    return new URL(url).origin
  } catch {
    return null
  }
}

/** Curated list first (cheap array scan, no DB hit for the common case),
 * then the user's own additions. */
function isBlockedHost(hostname: string): boolean {
  if (isTrackerHost(hostname)) return true
  return getCustomBlockedDomains().some((domain) => hostMatchesDomain(hostname, domain))
}

/**
 * Global request filter on the one shared `session.defaultSession` (every
 * tab's WebContentsView uses it — see tabManager.ts's createView, which
 * passes no partition). Never blocks `mainFrame` requests — Shields blocks
 * third-party trackers/ads loaded *by* a page, never the page itself.
 * Per-site opt-out (`site_shields.trackers_enabled`) is checked against the
 * *requesting page's* origin, not the tracker's, so disabling protection on
 * example.com doesn't affect blocking anywhere else.
 */
export function registerRequestBlocking(session: Session, tabs: TabManager): void {
  session.webRequest.onBeforeRequest((details, callback) => {
    if (details.resourceType === 'mainFrame') {
      callback({})
      return
    }

    let hostname: string
    try {
      hostname = new URL(details.url).hostname
    } catch {
      callback({})
      return
    }

    if (!isBlockedHost(hostname)) {
      callback({})
      return
    }

    const wcId = details.webContentsId
    const pageWc = wcId !== undefined ? webContents.fromId(wcId) : null
    const pageOrigin = pageWc ? safeOrigin(pageWc.getURL()) : null
    if (pageOrigin && !isTrackersEnabledForOrigin(pageOrigin)) {
      callback({})
      return
    }

    const tabId = wcId !== undefined ? tabs.tabIdForWebContentsId(wcId) : null
    if (tabId) tabs.incrementBlockedCount(tabId)
    callback({ cancel: true })
  })
}
