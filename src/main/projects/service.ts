import type { ProjectInfo } from '@shared/types/projects'
import { buildProjectInfo, discoverProjects } from './discovery'
import { setDevServerChangeListener } from './devServers'

let cache: ProjectInfo[] | null = null
let onChange: () => void = () => {}

export function setProjectsChangeListener(listener: () => void): void {
  onChange = listener
  setDevServerChangeListener((projectPath) => {
    refreshOne(projectPath)
    onChange()
  })
}

export function getAllProjects(): ProjectInfo[] {
  if (!cache) cache = discoverProjects()
  return cache
}

export function rescanProjects(): ProjectInfo[] {
  cache = discoverProjects()
  onChange()
  return cache
}

/** Re-derive a single project's info (after an override change or dev-server
 * state change) without re-scanning the whole ~/Projects tree. */
export function refreshOne(path: string): ProjectInfo | null {
  const updated = buildProjectInfo(path)
  if (!cache) cache = discoverProjects()
  if (updated) {
    const index = cache.findIndex((p) => p.path === path)
    if (index === -1) cache.push(updated)
    else cache[index] = updated
  }
  return updated
}
