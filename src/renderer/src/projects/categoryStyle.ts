import type { ProjectCategory } from '@shared/types/projects'

export const CATEGORY_COLORS: Record<ProjectCategory, string> = {
  AI: '#7C9CFF',
  Game: '#FF7C9C',
  'Web App': '#5FD4C4',
  'Mobile App': '#8B7CFF',
  Finance: '#6BE0A6',
  Entertainment: '#FFB86B',
  'Dev Tool': '#9CA3AF',
  Research: '#60A5FA',
  Utility: '#94A3B8',
  Unknown: '#6B7280'
}

export const ALL_CATEGORIES: ProjectCategory[] = [
  'AI',
  'Game',
  'Web App',
  'Mobile App',
  'Finance',
  'Entertainment',
  'Dev Tool',
  'Research',
  'Utility',
  'Unknown'
]
