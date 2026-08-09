import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import type { CommitEntry, GitInfo } from '@shared/types/projects'

const execFileAsync = promisify(execFile)

const EMPTY_GIT_INFO: GitInfo = {
  isRepo: false,
  branch: null,
  modifiedCount: 0,
  remoteUrl: null,
  lastCommitMessage: null,
  lastCommitDate: null
}

/**
 * Async, not `execFileSync` — this used to block the main process's event
 * loop for the entire duration of every git subprocess. With ~60 real
 * projects under ~/Projects and 5 sequential blocking calls each, a full
 * scan froze the whole app (every window, every IPC call) for the scan's
 * duration, not just the Projects page. `execFile` still runs a real git
 * process and still waits for its real output — it just doesn't block the
 * JS thread while doing so, and multiple calls (across projects, and the
 * few calls per project) can run concurrently.
 */
function git(dir: string, args: string[]): Promise<string | null> {
  return execFileAsync('git', args, { cwd: dir, encoding: 'utf-8', timeout: 3000 })
    .then(({ stdout }) => stdout.trim())
    .catch(() => null)
}

/**
 * Read-only. Never runs commit/push/reset/checkout — see SECURITY.md. Every
 * call here is a plain `git <read-only-subcommand>` with no user input
 * interpolated into the command itself (dir is a cwd, not an argument).
 * Three calls instead of five: `status --porcelain --branch` carries branch
 * name on its first line (`## branch...`) alongside the modified-file list,
 * and `log`'s `%x00` null-byte separator packs message+timestamp into one
 * call.
 */
export async function getGitInfo(dir: string): Promise<GitInfo> {
  if (!existsSync(join(dir, '.git'))) return EMPTY_GIT_INFO

  const [statusOutput, remoteUrl, lastCommitOutput] = await Promise.all([
    git(dir, ['status', '--porcelain', '--branch']),
    git(dir, ['remote', 'get-url', 'origin']),
    git(dir, ['log', '-1', '--format=%s%x00%ct'])
  ])

  const statusLines = statusOutput ? statusOutput.split('\n') : []
  const branchLine = statusLines[0] ?? ''
  // First line looks like "## main...origin/main [ahead 1]" or "## main".
  const branch = /^## ([^.\s]+)/.exec(branchLine)?.[1] ?? null
  const modifiedCount = statusLines.slice(1).filter((l) => l.trim().length > 0).length

  const [lastCommitMessage, lastCommitDateRaw] = lastCommitOutput?.split('\x00') ?? [null, null]

  return {
    isRepo: true,
    branch,
    modifiedCount,
    remoteUrl: remoteUrl || null,
    lastCommitMessage: lastCommitMessage || null,
    lastCommitDate: lastCommitDateRaw ? Number(lastCommitDateRaw) * 1000 : null
  }
}

export async function getRecentCommits(dir: string, limit = 10): Promise<CommitEntry[]> {
  const output = await git(dir, ['log', `-${limit}`, '--format=%h|%ct|%s'])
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
