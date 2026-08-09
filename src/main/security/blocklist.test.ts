import { describe, expect, it } from 'vitest'
import { isTrackerHost, TRACKER_DOMAINS } from './blocklist'

describe('isTrackerHost', () => {
  it('matches an exact listed domain', () => {
    expect(isTrackerHost('doubleclick.net')).toBe(true)
    expect(isTrackerHost('google-analytics.com')).toBe(true)
  })

  it('matches any subdomain of a listed domain', () => {
    expect(isTrackerHost('stats.google-analytics.com')).toBe(true)
    expect(isTrackerHost('www.doubleclick.net')).toBe(true)
    expect(isTrackerHost('a.b.c.doubleclick.net')).toBe(true)
  })

  it('does not match unrelated hosts, including near-miss suffixes', () => {
    expect(isTrackerHost('example.com')).toBe(false)
    expect(isTrackerHost('notdoubleclick.net')).toBe(false)
    expect(isTrackerHost('doubleclick.net.evil.com')).toBe(false)
  })

  it('every entry in the real list matches itself', () => {
    // Guards against a future typo silently making an entry unmatchable.
    for (const domain of TRACKER_DOMAINS) {
      expect(isTrackerHost(domain)).toBe(true)
    }
  })
})
