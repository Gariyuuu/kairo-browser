/** A curated list of well-known ad/tracking network hostnames — the same
 * category of domains every mainstream content blocker ships (this is a
 * small, real, hand-picked subset for a personal browser, not a claim to
 * comprehensiveness like EasyList/EasyPrivacy). Matches the exact host or
 * any subdomain of it. */
export const TRACKER_DOMAINS = [
  'doubleclick.net',
  'googlesyndication.com',
  'googleadservices.com',
  'google-analytics.com',
  'googletagmanager.com',
  'googletagservices.com',
  'adservice.google.com',
  'adservice.google.co.uk',
  'facebook.net',
  'connect.facebook.net',
  'pubmatic.com',
  'rubiconproject.com',
  'openx.net',
  'casalemedia.com',
  'criteo.com',
  'criteo.net',
  'taboola.com',
  'outbrain.com',
  'scorecardresearch.com',
  'quantserve.com',
  'moatads.com',
  'adnxs.com',
  'adsrvr.org',
  'bluekai.com',
  'demdex.net',
  'mathtag.com',
  'yieldmo.com',
  '3lift.com',
  'agkn.com',
  'adform.net',
  'smartadserver.com',
  'media.net',
  'branch.io',
  'appsflyer.com',
  'mixpanel.com',
  'segment.io',
  'amplitude.com',
  'hotjar.com',
  'fullstory.com',
  'crazyegg.com',
  'chartbeat.com',
  'ads-twitter.com',
  'analytics.twitter.com',
  'bat.bing.com',
  'clarity.ms'
]

/** Exact host match or any subdomain of it — the one matching rule shared
 * by the curated list and user-added custom domains alike. */
export function hostMatchesDomain(hostname: string, domain: string): boolean {
  return hostname === domain || hostname.endsWith(`.${domain}`)
}

export function isTrackerHost(hostname: string): boolean {
  return TRACKER_DOMAINS.some((domain) => hostMatchesDomain(hostname, domain))
}
