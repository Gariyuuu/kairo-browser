import { useEffect, useState } from 'react'
import type { CommitEntry, ProjectInfo } from '@shared/types/projects'
import './ActivityTab.css'
import './tabs.css'

export function ActivityTab({ project }: { project: ProjectInfo }): React.JSX.Element {
  const [commits, setCommits] = useState<CommitEntry[] | null>(null)

  useEffect(() => {
    setCommits(null)
    window.kairo?.projects.getActivity(project.path).then(setCommits)
  }, [project.path])

  if (!project.git.isRepo) {
    return <p className="kairo-tab-empty">This project isn&apos;t a git repository.</p>
  }

  if (commits === null) return <p className="kairo-tab-empty">Loading...</p>
  if (commits.length === 0) return <p className="kairo-tab-empty">No commits yet.</p>

  return (
    <ul className="kairo-activity">
      {commits.map((commit) => (
        <li key={commit.hash}>
          <span className="kairo-activity__hash">{commit.hash}</span>
          <span className="kairo-activity__message">{commit.message}</span>
          <span className="kairo-activity__date">
            {new Date(commit.date).toLocaleDateString()}
          </span>
        </li>
      ))}
    </ul>
  )
}
