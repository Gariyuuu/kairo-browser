import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import type { ProjectInfo } from '@shared/types/projects'
import { classifyProject, detectFramework, detectLanguages } from './classify'
import { getGitInfo } from './git'
import { getOverride } from '@main/storage/projectOverrides'
import { getDevServerInfo } from './devServers'

export const PROJECTS_ROOT = join(homedir(), 'Projects')

interface PackageJson {
  name?: string
  description?: string
  keywords?: string[]
  scripts?: Record<string, string>
  dependencies?: Record<string, string>
  devDependencies?: Record<string, string>
}

function readPackageJson(dir: string): PackageJson | null {
  const path = join(dir, 'package.json')
  if (!existsSync(path)) return null
  try {
    return JSON.parse(readFileSync(path, 'utf-8')) as PackageJson
  } catch {
    return null
  }
}

function detectPackageManager(dir: string): ProjectInfo['packageManager'] {
  if (existsSync(join(dir, 'pnpm-lock.yaml'))) return 'pnpm'
  if (existsSync(join(dir, 'yarn.lock'))) return 'yarn'
  if (existsSync(join(dir, 'bun.lockb'))) return 'bun'
  if (existsSync(join(dir, 'package-lock.json'))) return 'npm'
  return null
}

function readReadmeSummary(dir: string): string | null {
  const candidates = ['README.md', 'readme.md', 'Readme.md']
  const path = candidates.map((f) => join(dir, f)).find(existsSync)
  if (!path) return null
  try {
    const content = readFileSync(path, 'utf-8')
    const line = content
      .split('\n')
      .map((l) => l.trim())
      .find((l) => l.length > 0 && !l.startsWith('#') && !l.startsWith('![') && !l.startsWith('['))
    if (!line) return null
    return line.length > 220 ? `${line.slice(0, 217)}...` : line
  } catch {
    return null
  }
}

/** Signals that this directory is a real project, not shared infrastructure. */
function hasProjectManifest(dir: string): boolean {
  return (
    existsSync(join(dir, 'package.json')) ||
    existsSync(join(dir, '.git')) ||
    existsSync(join(dir, 'requirements.txt')) ||
    existsSync(join(dir, 'pyproject.toml')) ||
    existsSync(join(dir, 'Cargo.toml'))
  )
}

export function buildProjectInfo(dir: string): ProjectInfo | null {
  if (!hasProjectManifest(dir)) return null

  const pkg = readPackageJson(dir)
  const name = pkg?.name ?? dir.split('/').pop() ?? dir
  const scripts = pkg?.scripts ?? {}
  const languages = detectLanguages(dir, pkg !== null)
  const framework = detectFramework(pkg)
  const stat = statSync(dir)

  const info: Omit<ProjectInfo, 'category' | 'git' | 'devServer' | 'override'> = {
    id: dir,
    name,
    path: dir,
    framework,
    languages,
    packageManager: detectPackageManager(dir),
    hasGit: existsSync(join(dir, '.git')),
    hasReadme: existsSync(join(dir, 'README.md')) || existsSync(join(dir, 'readme.md')),
    hasEnvExample: existsSync(join(dir, '.env.example')),
    hasEnvFile: existsSync(join(dir, '.env')) || existsSync(join(dir, '.env.local')),
    scripts,
    readmeSummary: readReadmeSummary(dir),
    lastModified: stat.mtimeMs
  }

  const override = getOverride(dir)

  return {
    ...info,
    category: override.category ?? classifyProject({ name, pkg, dir }),
    git: getGitInfo(dir),
    devServer: getDevServerInfo(dir),
    override
  }
}

export function getFullReadme(dir: string): string | null {
  if (!isValidReadmeDir(dir)) return null
  const candidates = ['README.md', 'readme.md', 'Readme.md']
  const path = candidates.map((f) => join(dir, f)).find(existsSync)
  if (!path) return null
  try {
    return readFileSync(path, 'utf-8')
  } catch {
    return null
  }
}

function isValidReadmeDir(dir: string): boolean {
  return dir.startsWith(`${PROJECTS_ROOT}/`) && !dir.includes('..') && existsSync(dir)
}

/** Read-only scan of ~/Projects. Never writes to, moves, or modifies anything found. */
export function discoverProjects(): ProjectInfo[] {
  if (!existsSync(PROJECTS_ROOT)) return []

  const entries = readdirSync(PROJECTS_ROOT, { withFileTypes: true })
    .filter((e) => e.isDirectory() && !e.name.startsWith('.'))
    .map((e) => join(PROJECTS_ROOT, e.name))

  const projects: ProjectInfo[] = []
  for (const dir of entries) {
    try {
      const info = buildProjectInfo(dir)
      if (info) projects.push(info)
    } catch {
      // Unreadable directory (permissions, symlink loop, etc.) — skip it.
    }
  }

  return projects.sort((a, b) => b.lastModified - a.lastModified)
}
