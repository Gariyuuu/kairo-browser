export type ProjectCategory =
  | 'AI'
  | 'Game'
  | 'Web App'
  | 'Mobile App'
  | 'Finance'
  | 'Entertainment'
  | 'Dev Tool'
  | 'Research'
  | 'Utility'
  | 'Unknown'

export type ProjectStatus =
  | 'Idea'
  | 'Prototype'
  | 'Active'
  | 'Polishing'
  | 'Maintenance'
  | 'Paused'
  | 'Archived'

export interface GitInfo {
  isRepo: boolean
  branch: string | null
  modifiedCount: number
  remoteUrl: string | null
  lastCommitMessage: string | null
  lastCommitDate: number | null
}

export interface DevServerInfo {
  running: boolean
  port: number | null
  script: string | null
  startedAt: number | null
}

export interface ProjectOverride {
  category: ProjectCategory | null
  status: ProjectStatus | null
  favorite: boolean
  color: string | null
  notes: string
  deploymentUrl: string | null
}

export interface CommitEntry {
  hash: string
  message: string
  date: number
}

export interface ProjectInfo {
  id: string
  name: string
  path: string
  category: ProjectCategory
  framework: string | null
  languages: string[]
  packageManager: 'pnpm' | 'yarn' | 'npm' | 'bun' | null
  hasGit: boolean
  hasReadme: boolean
  hasEnvExample: boolean
  hasEnvFile: boolean
  scripts: Record<string, string>
  readmeSummary: string | null
  lastModified: number
  git: GitInfo
  devServer: DevServerInfo
  override: ProjectOverride
}
