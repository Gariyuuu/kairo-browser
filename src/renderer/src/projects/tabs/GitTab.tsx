import { ExternalLink } from 'lucide-react'
import type { ProjectInfo } from '@shared/types/projects'
import './tabs.css'

export function GitTab({ project }: { project: ProjectInfo }): React.JSX.Element {
  if (!project.git.isRepo) {
    return <p className="kairo-tab-empty">This project isn&apos;t a git repository.</p>
  }

  return (
    <div>
      <div className="kairo-tab-section">
        <dl className="kairo-tab-kv">
          <div className="kairo-tab-kv__row">
            <dt>Branch</dt>
            <dd>{project.git.branch ?? 'unknown'}</dd>
          </div>
          <div className="kairo-tab-kv__row">
            <dt>Modified files</dt>
            <dd>{project.git.modifiedCount}</dd>
          </div>
          <div className="kairo-tab-kv__row">
            <dt>Last commit</dt>
            <dd>{project.git.lastCommitMessage ?? '—'}</dd>
          </div>
          <div className="kairo-tab-kv__row">
            <dt>Remote</dt>
            <dd title={project.git.remoteUrl ?? undefined}>{project.git.remoteUrl ?? 'none'}</dd>
          </div>
        </dl>
      </div>

      {project.git.remoteUrl && (
        <button
          className="kairo-tab-btn"
          onClick={() => window.kairo?.projects.openGithub(project.git.remoteUrl)}
        >
          <ExternalLink size={13} /> Open on GitHub
        </button>
      )}
    </div>
  )
}
