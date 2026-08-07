import { existsSync } from 'node:fs'
import { join } from 'node:path'
import type { ProjectCategory } from '@shared/types/projects'

interface PackageJsonLike {
  name?: string
  description?: string
  keywords?: string[]
  dependencies?: Record<string, string>
  devDependencies?: Record<string, string>
}

function allDeps(pkg: PackageJsonLike | null): Set<string> {
  if (!pkg) return new Set()
  return new Set([
    ...Object.keys(pkg.dependencies ?? {}),
    ...Object.keys(pkg.devDependencies ?? {})
  ])
}

const FRAMEWORK_PRIORITY: { match: string[]; label: string }[] = [
  { match: ['electron'], label: 'Electron' },
  { match: ['next'], label: 'Next.js' },
  { match: ['expo'], label: 'Expo' },
  { match: ['react-native'], label: 'React Native' },
  { match: ['vite'], label: 'Vite' },
  { match: ['@sveltejs/kit', 'svelte'], label: 'Svelte' },
  { match: ['vue'], label: 'Vue' },
  { match: ['astro'], label: 'Astro' },
  { match: ['express'], label: 'Express' },
  { match: ['fastify'], label: 'Fastify' },
  { match: ['react'], label: 'React' }
]

export function detectFramework(pkg: PackageJsonLike | null): string | null {
  const deps = allDeps(pkg)
  for (const entry of FRAMEWORK_PRIORITY) {
    if (entry.match.some((dep) => deps.has(dep))) return entry.label
  }
  return null
}

export function detectLanguages(dir: string, hasPackageJson: boolean): string[] {
  const languages: string[] = []
  if (existsSync(join(dir, 'tsconfig.json'))) languages.push('TypeScript')
  else if (hasPackageJson) languages.push('JavaScript')
  if (existsSync(join(dir, 'requirements.txt')) || existsSync(join(dir, 'pyproject.toml'))) {
    languages.push('Python')
  }
  if (existsSync(join(dir, 'Cargo.toml'))) languages.push('Rust')
  if (existsSync(join(dir, 'go.mod'))) languages.push('Go')
  return languages
}

const AI_DEPS = ['@anthropic-ai/sdk', 'openai', 'langchain', '@langchain/core', 'ollama']
const GAME_DEPS = ['phaser', 'three', '@react-three/fiber', 'pixi.js', 'matter-js', 'kaboom']
const MOBILE_DEPS = ['react-native', 'expo']

const FINANCE_WORDS = ['trading', 'finance', 'stock', 'bet', 'wager', 'hyperliquid', 'odds']
const ENTERTAINMENT_WORDS = ['anime', 'drama', 'music', 'media', 'movie', 'video']
const GAME_WORDS = ['game', 'arena', 'chess', 'poker', 'puzzle', 'duel', 'chamber']

function nameSignals(name: string, words: string[]): boolean {
  const lower = name.toLowerCase()
  return words.some((w) => lower.includes(w))
}

export function classifyProject(args: {
  name: string
  pkg: PackageJsonLike | null
  dir: string
}): ProjectCategory {
  const { name, pkg, dir } = args
  const deps = allDeps(pkg)
  const keywords = (pkg?.keywords ?? []).map((k) => k.toLowerCase())
  const description = (pkg?.description ?? '').toLowerCase()
  const haystack = `${name} ${description} ${keywords.join(' ')}`.toLowerCase()

  if (AI_DEPS.some((d) => deps.has(d)) || haystack.includes('ai ')) return 'AI'
  if (GAME_DEPS.some((d) => deps.has(d)) || nameSignals(haystack, GAME_WORDS)) return 'Game'
  if (MOBILE_DEPS.some((d) => deps.has(d))) return 'Mobile App'
  if (nameSignals(haystack, FINANCE_WORDS)) return 'Finance'
  if (nameSignals(haystack, ENTERTAINMENT_WORDS)) return 'Entertainment'

  if (existsSync(join(dir, 'requirements.txt')) || existsSync(join(dir, 'pyproject.toml'))) {
    return 'Research'
  }

  if (deps.has('electron')) return 'Dev Tool'
  if (deps.has('next') || deps.has('vite') || deps.has('react') || deps.has('vue')) {
    return 'Web App'
  }
  if (deps.has('express') || deps.has('fastify')) return 'Dev Tool'
  if (pkg) return 'Utility'

  return 'Unknown'
}
