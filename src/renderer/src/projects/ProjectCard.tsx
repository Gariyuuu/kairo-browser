import { Folder, GitBranch, Star, Terminal, Code2, Bot, Circle } from 'lucide-react'
import type { ProjectInfo } from '@shared/types/projects'
import { CATEGORY_COLORS } from './categoryStyle'
import { relativeTime } from '@renderer/utils/relativeTime'
import './ProjectCard.css'

interface Props {
  project: ProjectInfo
  onOpen: () => void
}

export function ProjectCard({ project, onOpen }: Props): React.JSX.Element {
  const color = project.override.color ?? CATEGORY_COLORS[project.category]

  function toggleFavorite(e: React.MouseEvent): void {
    e.stopPropagation()
    window.kairo?.projects.setOverride(project.path, { favorite: !project.override.favorite })
  }

  return (
    <div className="kairo-project-card" onClick={onOpen} style={{ '--card-accent': color } as React.CSSProperties}>
      <div className="kairo-project-card__top">
        <span className="kairo-project-card__dot" />
        {project.override.status && (
          <span className="kairo-project-card__status">{project.override.status}</span>
        )}
        <button
          className={`kairo-project-card__star${project.override.favorite ? ' kairo-project-card__star--active' : ''}`}
          onClick={toggleFavorite}
          aria-label="Toggle favorite"
        >
          <Star size={13} fill={project.override.favorite ? 'currentColor' : 'none'} />
        </button>
      </div>

      <h2 className="kairo-project-card__name">{project.name}</h2>

      <div className="kairo-project-card__meta">
        <span className="kairo-project-card__category">{project.category}</span>
        {project.framework && <span>{project.framework}</span>}
      </div>

      {project.readmeSummary && <p className="kairo-project-card__desc">{project.readmeSummary}</p>}

      <div className="kairo-project-card__footer">
        {project.git.isRepo && (
          <span className="kairo-project-card__git">
            <GitBranch size={11} />
            {project.git.branch ?? '—'}
            {project.git.modifiedCount > 0 && (
              <span className="kairo-project-card__dirty">{project.git.modifiedCount}</span>
            )}
          </span>
        )}
        {project.devServer.running && (
          <span className="kairo-project-card__running">
            <Circle size={7} fill="currentColor" />
            {project.devServer.port ? `:${project.devServer.port}` : 'running'}
          </span>
        )}
        <span className="kairo-project-card__time">{relativeTime(project.lastModified)}</span>
      </div>

      <div className="kairo-project-card__actions">
        <button
          aria-label="Open folder"
          onClick={(e) => {
            e.stopPropagation()
            window.kairo?.projects.openFolder(project.path)
          }}
        >
          <Folder size={13} />
        </button>
        <button
          aria-label="Open in VS Code"
          onClick={(e) => {
            e.stopPropagation()
            window.kairo?.projects.openInVSCode(project.path)
          }}
        >
          <Code2 size={13} />
        </button>
        <button
          aria-label="Open terminal"
          onClick={(e) => {
            e.stopPropagation()
            window.kairo?.projects.openTerminal(project.path)
          }}
        >
          <Terminal size={13} />
        </button>
        <button
          aria-label="Launch Claude Code"
          onClick={(e) => {
            e.stopPropagation()
            window.kairo?.projects.launchClaudeCode(project.path)
          }}
        >
          <Bot size={13} />
        </button>
      </div>
    </div>
  )
}
