import { execFile } from 'node:child_process'
import { existsSync } from 'node:fs'
import { clipboard, shell } from 'electron'
import type { ProjectInfo } from '@shared/types/projects'
import { PROJECTS_ROOT } from './discovery'
import { getRecentCommits } from './git'

/**
 * Defense in depth: every action here takes a project path from the
 * renderer over IPC. Before touching the filesystem or spawning anything,
 * confirm it actually resolves to a real, existing directory directly under
 * ~/Projects — never trust the IPC argument on its own.
 */
export function isValidProjectPath(path: string): boolean {
  if (!path.startsWith(`${PROJECTS_ROOT}/`)) return false
  if (path.includes('..')) return false
  return existsSync(path)
}

function appleScript(script: string): void {
  execFile('osascript', ['-e', script], (error) => {
    if (error) console.error('[kairo] osascript failed', error)
  })
}

function escapeForAppleScript(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/"/g, '\\"')
}

export function openFolder(path: string): void {
  if (!isValidProjectPath(path)) return
  void shell.openPath(path)
}

export function openInVSCode(path: string): void {
  if (!isValidProjectPath(path)) return
  execFile('open', ['-a', 'Visual Studio Code', path], (error) => {
    if (error) console.error('[kairo] failed to open VS Code', error)
  })
}

export function openTerminal(path: string): void {
  if (!isValidProjectPath(path)) return
  const escaped = escapeForAppleScript(path)
  appleScript(`tell application "Terminal" to do script "cd " & quoted form of "${escaped}"`)
  appleScript('tell application "Terminal" to activate')
}

export function launchClaudeCode(path: string): void {
  if (!isValidProjectPath(path)) return
  const escaped = escapeForAppleScript(path)
  appleScript(
    `tell application "Terminal" to do script "cd " & quoted form of "${escaped}" & " && claude"`
  )
  appleScript('tell application "Terminal" to activate')
}

export function copyPath(path: string): void {
  if (!isValidProjectPath(path)) return
  clipboard.writeText(path)
}

function toGithubUrl(remoteUrl: string): string | null {
  const sshMatch = /^git@github\.com:(.+?)(\.git)?$/.exec(remoteUrl)
  if (sshMatch) return `https://github.com/${sshMatch[1]}`
  const httpsMatch = /^https:\/\/github\.com\/(.+?)(\.git)?$/.exec(remoteUrl)
  if (httpsMatch) return `https://github.com/${httpsMatch[1]}`
  return null
}

export function openGithub(remoteUrl: string | null): void {
  if (!remoteUrl) return
  const url = toGithubUrl(remoteUrl)
  if (url) void shell.openExternal(url)
}

export function openDeployment(deploymentUrl: string | null): void {
  if (!deploymentUrl) return
  try {
    const parsed = new URL(deploymentUrl)
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      void shell.openExternal(deploymentUrl)
    }
  } catch {
    // invalid URL, ignore
  }
}

export function openLocalhost(port: number | null): void {
  if (!port) return
  void shell.openExternal(`http://localhost:${port}`)
}

/**
 * A concise, human-readable summary for pasting into Claude Code or
 * elsewhere. Deliberately excludes any .env content or secret values —
 * only structural facts (stack, branch, scripts, recent commit subjects).
 */
export async function copyProjectContext(project: ProjectInfo): Promise<void> {
  if (!isValidProjectPath(project.path)) return

  const lines: string[] = [`# ${project.name}`, '']
  lines.push(`Path: ${project.path}`)
  lines.push(`Category: ${project.category}`)
  if (project.framework) lines.push(`Framework: ${project.framework}`)
  if (project.languages.length) lines.push(`Languages: ${project.languages.join(', ')}`)
  if (project.override.status) lines.push(`Status: ${project.override.status}`)
  if (project.git.isRepo) {
    lines.push(`Branch: ${project.git.branch ?? 'unknown'}`)
    lines.push(`Modified files: ${project.git.modifiedCount}`)
  }
  if (project.readmeSummary) lines.push('', `README: ${project.readmeSummary}`)

  const scriptNames = Object.keys(project.scripts)
  if (scriptNames.length) {
    lines.push('', 'Scripts:', ...scriptNames.map((s) => `- ${s}: ${project.scripts[s]}`))
  }

  const commits = await getRecentCommits(project.path, 5)
  if (commits.length) {
    lines.push('', 'Recent commits:', ...commits.map((c) => `- ${c.hash} ${c.message}`))
  }

  clipboard.writeText(lines.join('\n'))
}
