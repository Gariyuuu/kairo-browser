import type { ProjectCategory, ProjectInfo, ProjectStatus } from '@shared/types/projects'
import { relativeTime } from '@renderer/utils/relativeTime'
import { ALL_CATEGORIES } from '../categoryStyle'
import './tabs.css'

const STATUSES: ProjectStatus[] = [
  'Idea',
  'Prototype',
  'Active',
  'Polishing',
  'Maintenance',
  'Paused',
  'Archived'
]

export function OverviewTab({ project }: { project: ProjectInfo }): React.JSX.Element {
  return (
    <div>
      <div className="kairo-tab-section">
        <p className="kairo-tab-section__label">Metadata</p>
        <div className="kairo-tab-chips">
          <select
            className="kairo-tab-select"
            value={project.override.status ?? ''}
            onChange={(e) =>
              window.kairo?.projects.setOverride(project.path, {
                status: (e.target.value || null) as ProjectStatus | null
              })
            }
          >
            <option value="">Set status...</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          <select
            className="kairo-tab-select"
            value={project.override.category ?? ''}
            onChange={(e) =>
              window.kairo?.projects.setOverride(project.path, {
                category: (e.target.value || null) as ProjectCategory | null
              })
            }
          >
            <option value="">Auto ({project.category})</option>
            {ALL_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
      </div>

      {project.readmeSummary && (
        <div className="kairo-tab-section">
          <p className="kairo-tab-section__label">Description</p>
          <p style={{ fontSize: 13, color: 'var(--kairo-text-muted)', margin: 0 }}>
            {project.readmeSummary}
          </p>
        </div>
      )}

      <div className="kairo-tab-section">
        <p className="kairo-tab-section__label">Stack</p>
        <div className="kairo-tab-chips">
          {project.framework && <span className="kairo-tab-chip">{project.framework}</span>}
          {project.languages.map((lang) => (
            <span className="kairo-tab-chip" key={lang}>
              {lang}
            </span>
          ))}
          {project.packageManager && (
            <span className="kairo-tab-chip">{project.packageManager}</span>
          )}
          {!project.framework && project.languages.length === 0 && (
            <span className="kairo-tab-empty">No stack signals detected.</span>
          )}
        </div>
      </div>

      <div className="kairo-tab-section">
        <p className="kairo-tab-section__label">Details</p>
        <dl className="kairo-tab-kv">
          <div className="kairo-tab-kv__row">
            <dt>Path</dt>
            <dd title={project.path}>{project.path}</dd>
          </div>
          <div className="kairo-tab-kv__row">
            <dt>Last modified</dt>
            <dd>{relativeTime(project.lastModified)}</dd>
          </div>
          <div className="kairo-tab-kv__row">
            <dt>Environment config</dt>
            <dd>
              {project.hasEnvExample || project.hasEnvFile
                ? [
                    project.hasEnvExample && '.env.example',
                    project.hasEnvFile && '.env present'
                  ]
                    .filter(Boolean)
                    .join(', ')
                : 'None detected'}
            </dd>
          </div>
        </dl>
      </div>
    </div>
  )
}
