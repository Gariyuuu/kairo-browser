import { execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import type { CommitEntry, GitInfo } from '@shared/types/projects'

const EMPTY_GIT_INFO: GitInfo = {
  isRepo: false,
  branch: null,
  modifiedCount: 0,
  remoteUrl: null,
  lastCommitMessage: null,
  lastCommitDate: null
}

function git(dir: string, args: string[]): string | null {
  try {
    return execFileSync('git', args, {
      cwd: dir,
      encoding: 'utf-8',
      timeout: 3000,
      stdio: ['ignore', 'pipe', 'ignore']
    }).trim()
  } catch {
    return null
  }
}

/**
 * Read-only. Never runs commit/push/reset/checkout — see SECURITY.md. Every
 * call here is a plain `git <read-only-subcommand>` with no user input
 * interpolated into the command itself (dir is a cwd, not an argument).
 */
export function getGitInfo(dir: string): GitInfo {
  if (!existsSync(join(dir, '.git'))) return EMPTY_GIT_INFO

  const branch = git(dir, ['branch', '--show-current'])
  const status = git(dir, ['status', '--porcelain'])
  const remoteUrl = git(dir, ['remote', 'get-url', 'origin'])
  const lastCommitMessage = git(dir, ['log', '-1', '--format=%s'])
  const lastCommitDateRaw = git(dir, ['log', '-1', '--format=%ct'])

  return {
    isRepo: true,
    branch: branch || null,
    modifiedCount: status ? status.split('\n').filter((l) => l.trim().length > 0).length : 0,
    remoteUrl: remoteUrl || null,
    lastCommitMessage: lastCommitMessage || null,
    lastCommitDate: lastCommitDateRaw ? Number(lastCommitDateRaw) * 1000 : null
  }
}

export function getRecentCommits(dir: string, limit = 10): CommitEntry[] {
  const output = git(dir, ['log', `-${limit}`, '--format=%h|%ct|%s'])
  if (!output) return []
  return output
    .split('\n')
    .filter(Boolean)
    .map((line) => {
      const [hash, dateRaw, ...rest] = line.split('|')
      return {
        hash: hash ?? '',
        date: dateRaw ? Number(dateRaw) * 1000 : 0,
        message: rest.join('|')
      }
    })
}
