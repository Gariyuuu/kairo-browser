import { type ChildProcess, spawn } from 'node:child_process'
import type { DevServerInfo, ProjectInfo } from '@shared/types/projects'

interface RunningServer {
  process: ChildProcess
  port: number | null
  script: string
  startedAt: number
  log: string[]
}

const running = new Map<string, RunningServer>()
const MAX_LOG_LINES = 300
const PORT_PATTERN = /(?:localhost|127\.0\.0\.1):(\d{2,5})/

let onChange: (projectPath: string) => void = () => {}

export function setDevServerChangeListener(listener: (projectPath: string) => void): void {
  onChange = listener
}

function commandFor(packageManager: ProjectInfo['packageManager']): string {
  switch (packageManager) {
    case 'pnpm':
      return 'pnpm'
    case 'yarn':
      return 'yarn'
    case 'bun':
      return 'bun'
    default:
      return 'npm'
  }
}

function pickScript(scripts: Record<string, string>, requested?: string): string | null {
  if (requested && scripts[requested]) return requested
  if (scripts.dev) return 'dev'
  if (scripts.start) return 'start'
  return null
}

/** Only ever starts a process on an explicit user action — never automatically. */
export function startDevServer(
  projectPath: string,
  packageManager: ProjectInfo['packageManager'],
  scripts: Record<string, string>,
  requestedScript?: string
): boolean {
  if (running.has(projectPath)) return false

  const script = pickScript(scripts, requestedScript)
  if (!script) return false

  const cmd = commandFor(packageManager)
  const child = spawn(cmd, ['run', script], { cwd: projectPath, shell: false })

  const server: RunningServer = { process: child, port: null, script, startedAt: Date.now(), log: [] }
  running.set(projectPath, server)

  const appendLog = (chunk: Buffer): void => {
    const text = chunk.toString('utf-8')
    server.log.push(...text.split('\n').filter(Boolean))
    if (server.log.length > MAX_LOG_LINES) server.log.splice(0, server.log.length - MAX_LOG_LINES)

    if (server.port === null) {
      const match = PORT_PATTERN.exec(text)
      if (match?.[1]) {
        server.port = Number(match[1])
        onChange(projectPath)
      }
    }
  }

  child.stdout?.on('data', appendLog)
  child.stderr?.on('data', appendLog)
  child.on('exit', () => {
    running.delete(projectPath)
    onChange(projectPath)
  })

  onChange(projectPath)
  return true
}

export function stopDevServer(projectPath: string): void {
  const server = running.get(projectPath)
  if (!server) return
  server.process.kill('SIGTERM')
  running.delete(projectPath)
  onChange(projectPath)
}

export function getDevServerInfo(projectPath: string): DevServerInfo {
  const server = running.get(projectPath)
  if (!server) return { running: false, port: null, script: null, startedAt: null }
  return { running: true, port: server.port, script: server.script, startedAt: server.startedAt }
}

export function getDevServerLog(projectPath: string): string[] {
  return running.get(projectPath)?.log ?? []
}

/** Called on app quit so we never leave orphaned dev server processes running. */
export function stopAllDevServers(): void {
  for (const [path] of running) stopDevServer(path)
}
