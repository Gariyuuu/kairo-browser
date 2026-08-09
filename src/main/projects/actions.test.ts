import { describe, expect, it } from 'vitest'
import { isValidProjectPath } from './actions'
import { PROJECTS_ROOT } from './discovery'

/**
 * Exercised against the real filesystem, not mocked — this repo itself
 * (kairo-browser) is guaranteed to exist under PROJECTS_ROOT on any
 * machine running this test suite, since that's where the repo lives.
 * This is CLAUDE.md rule 4's defense-in-depth check (every project-path
 * IPC handler re-validates server-side); it's worth a real test.
 */
describe('isValidProjectPath', () => {
  it('accepts a real, existing directory directly under PROJECTS_ROOT', () => {
    expect(isValidProjectPath(`${PROJECTS_ROOT}/kairo-browser`)).toBe(true)
  })

  it('rejects a path outside PROJECTS_ROOT even if it exists', () => {
    expect(isValidProjectPath('/tmp')).toBe(false)
    expect(isValidProjectPath('/Users')).toBe(false)
  })

  it('rejects path traversal attempts even when prefixed correctly', () => {
    expect(isValidProjectPath(`${PROJECTS_ROOT}/../etc/passwd`)).toBe(false)
    expect(isValidProjectPath(`${PROJECTS_ROOT}/kairo-browser/../../etc`)).toBe(false)
  })

  it('rejects a well-formed but non-existent project path', () => {
    expect(isValidProjectPath(`${PROJECTS_ROOT}/this-project-does-not-exist-xyz`)).toBe(false)
  })

  it('rejects an empty string', () => {
    expect(isValidProjectPath('')).toBe(false)
  })
})
