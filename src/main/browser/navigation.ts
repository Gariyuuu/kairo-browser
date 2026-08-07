const ALLOWED_NAVIGATION_PROTOCOLS = new Set(['http:', 'https:', 'kairo:', 'file:', 'about:'])

/** Guards a WebContentsView against navigating to a disallowed scheme. */
export function isNavigationAllowed(urlString: string): boolean {
  try {
    const url = new URL(urlString)
    return ALLOWED_NAVIGATION_PROTOCOLS.has(url.protocol)
  } catch {
    return false
  }
}

const URL_LIKE = /^(https?:\/\/)?([\w-]+\.)+[a-z]{2,}(:\d+)?(\/.*)?$/i
const LOCALHOST_LIKE = /^(localhost|127\.0\.0\.1|0\.0\.0\.0)(:\d+)?(\/.*)?$/i

/**
 * Turns raw URL-bar input into a navigable URL: pass through real URLs,
 * add https:// to bare domains, and route everything else to search.
 */
export function resolveOmniboxInput(
  raw: string,
  searchTemplate = 'https://www.google.com/search?q=%s'
): string {
  const input = raw.trim()
  if (!input) return 'kairo://home'

  if (/^[a-z][a-z0-9+.-]*:\/\//i.test(input) || input.startsWith('kairo://')) {
    return input
  }

  if (LOCALHOST_LIKE.test(input)) {
    return `http://${input}`
  }

  if (URL_LIKE.test(input) && !input.includes(' ')) {
    return `https://${input}`
  }

  return searchTemplate.replace('%s', encodeURIComponent(input))
}
