import { useEffect, useRef, useState } from 'react'
import type { ProjectInfo } from '@shared/types/projects'
import './NotesTab.css'

export function NotesTab({ project }: { project: ProjectInfo }): React.JSX.Element {
  const [value, setValue] = useState(project.override.notes)
  const timer = useRef<number | null>(null)

  useEffect(() => setValue(project.override.notes), [project.path, project.override.notes])

  function onChange(next: string): void {
    setValue(next)
    if (timer.current) window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => {
      window.kairo?.projects.setOverride(project.path, { notes: next })
    }, 500)
  }

  return (
    <textarea
      className="kairo-notes"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder="Notes for this project — saved automatically."
    />
  )
}
