import type { ProjectInfo } from '@shared/types/projects'
import { buildProjectInfo, discoverProjects } from './discovery'
import { setDevServerChangeListener } from './devServers'

let cache: ProjectInfo[] | null = null
let onChange: () => void = () => {}

export function setProjectsChangeListener(listener: () => void): void {
  onChange = listener
  setDevServerChangeListener((projectPath) => {
    void refreshOne(projectPath).then(() => onChange())
  })
}

export async function getAllProjects(): Promise<ProjectInfo[]> {
  if (!cache) cache = await discoverProjects()
  return cache
}

export async function rescanProjects(): Promise<ProjectInfo[]> {
  cache = await discoverProjects()
  onChange()
  return cache
}

/** Re-derive a single project's info (after an override change or dev-server
 * state change) without re-scanning the whole ~/Projects tree. */
export async function refreshOne(path: string): Promise<ProjectInfo | null> {
  const updated = await buildProjectInfo(path)
  if (!cache) cache = await discoverProjects()
  if (updated) {
    const index = cache.findIndex((p) => p.path === path)
    if (index === -1) cache.push(updated)
    else cache[index] = updated
  }
  return updated
}
