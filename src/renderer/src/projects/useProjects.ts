import { useEffect, useState } from 'react'
import type { ProjectInfo } from '@shared/types/projects'

export function useProjects(): {
  projects: ProjectInfo[]
  loading: boolean
  rescan: () => Promise<void>
} {
  const [projects, setProjects] = useState<ProjectInfo[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    window.kairo?.projects.getAll().then((all) => {
      if (!cancelled) {
        setProjects(all)
        setLoading(false)
      }
    })
    const off = window.kairo?.projects.onChanged(() => {
      window.kairo?.projects.getAll().then((all) => {
        if (!cancelled) setProjects(all)
      })
    })
    return () => {
      cancelled = true
      off?.()
    }
  }, [])

  async function rescan(): Promise<void> {
    setLoading(true)
    const all = (await window.kairo?.projects.rescan()) ?? []
    setProjects(all)
    setLoading(false)
  }

  return { projects, loading, rescan }
}
