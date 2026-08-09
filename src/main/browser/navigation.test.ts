import { describe, expect, it } from 'vitest'
import { isNavigationAllowed, resolveOmniboxInput } from './navigation'

describe('isNavigationAllowed', () => {
  it('allows the protocols a tab is actually permitted to load', () => {
    expect(isNavigationAllowed('https://example.com')).toBe(true)
    expect(isNavigationAllowed('http://example.com')).toBe(true)
    expect(isNavigationAllowed('kairo://home')).toBe(true)
    expect(isNavigationAllowed('file:///Users/x/index.html')).toBe(true)
    expect(isNavigationAllowed('about:blank')).toBe(true)
  })

  it('blocks protocols that could otherwise escape the sandboxed tab model', () => {
    expect(isNavigationAllowed('javascript:alert(1)')).toBe(false)
    expect(isNavigationAllowed('chrome://settings')).toBe(false)
    expect(isNavigationAllowed('data:text/html,<script>alert(1)</script>')).toBe(false)
  })

  it('rejects unparseable input rather than throwing', () => {
    expect(isNavigationAllowed('not a url at all')).toBe(false)
    expect(isNavigationAllowed('')).toBe(false)
  })
})

describe('resolveOmniboxInput', () => {
  it('sends empty input home', () => {
    expect(resolveOmniboxInput('')).toBe('kairo://home')
    expect(resolveOmniboxInput('   ')).toBe('kairo://home')
  })

  it('passes through anything that is already a real URL', () => {
    expect(resolveOmniboxInput('https://example.com')).toBe('https://example.com')
    expect(resolveOmniboxInput('http://example.com/path?q=1')).toBe('http://example.com/path?q=1')
    expect(resolveOmniboxInput('kairo://history')).toBe('kairo://history')
  })

  it('adds http:// to bare localhost/loopback input', () => {
    expect(resolveOmniboxInput('localhost:5173')).toBe('http://localhost:5173')
    expect(resolveOmniboxInput('127.0.0.1:8080')).toBe('http://127.0.0.1:8080')
  })

  it('adds https:// to bare domain-looking input', () => {
    expect(resolveOmniboxInput('example.com')).toBe('https://example.com')
    expect(resolveOmniboxInput('sub.example.co.uk/path')).toBe('https://sub.example.co.uk/path')
  })

  it('routes anything else to the search template', () => {
    expect(resolveOmniboxInput('how does kairo work')).toBe(
      'https://www.google.com/search?q=how%20does%20kairo%20work'
    )
    expect(resolveOmniboxInput('best pizza near me', 'https://kagi.com/search?q=%s')).toBe(
      'https://kagi.com/search?q=best%20pizza%20near%20me'
    )
  })

  it('treats domain-like text containing a space as a search, not a URL', () => {
    expect(resolveOmniboxInput('example.com is cool')).not.toMatch(/^https:\/\/example\.com/)
  })
})
