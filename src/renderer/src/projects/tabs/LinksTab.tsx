import { useEffect, useState } from 'react'
import { ExternalLink } from 'lucide-react'
import type { ProjectInfo } from '@shared/types/projects'
import './tabs.css'
import './LinksTab.css'

export function LinksTab({ project }: { project: ProjectInfo }): React.JSX.Element {
  const [deploymentUrl, setDeploymentUrl] = useState(project.override.deploymentUrl ?? '')

  // Only re-syncs the draft when switching to a *different* project — not
  // on every override change — so a value the user is mid-typing isn't
  // clobbered by an unrelated override update.
  useEffect(
    () => setDeploymentUrl(project.override.deploymentUrl ?? ''),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [project.path]
  )

  function saveDeploymentUrl(): void {
    window.kairo?.projects.setOverride(project.path, {
      deploymentUrl: deploymentUrl.trim() || null
    })
  }

  return (
    <div>
      <div className="kairo-tab-section">
        <p className="kairo-tab-section__label">Repository</p>
        {project.git.remoteUrl ? (
          <button
            className="kairo-tab-btn"
            onClick={() => window.kairo?.projects.openGithub(project.git.remoteUrl)}
          >
            <ExternalLink size={13} /> {project.git.remoteUrl}
          </button>
        ) : (
          <p className="kairo-tab-empty">No git remote configured.</p>
        )}
      </div>

      <div className="kairo-tab-section">
        <p className="kairo-tab-section__label">Deployment</p>
        <p style={{ fontSize: 11.5, color: 'var(--kairo-text-faint)', marginTop: 0 }}>
          Kairo can&apos;t detect a live deployment automatically yet — set the URL here once you
          know it.
        </p>
        <div className="kairo-links__deploy-row">
          <input
            className="kairo-links__deploy-input"
            value={deploymentUrl}
            onChange={(e) => setDeploymentUrl(e.target.value)}
            onBlur={saveDeploymentUrl}
            placeholder="https://your-app.vercel.app"
          />
          {project.override.deploymentUrl && (
            <button
              className="kairo-tab-btn"
              onClick={() => window.kairo?.projects.openDeployment(project.override.deploymentUrl)}
            >
              <ExternalLink size={13} />
            </button>
          )}
        </div>
      </div>

      {project.devServer.running && project.devServer.port && (
        <div className="kairo-tab-section">
          <p className="kairo-tab-section__label">Local</p>
          <button
            className="kairo-tab-btn"
            onClick={() => window.kairo?.projects.openLocalhost(project.devServer.port)}
          >
            <ExternalLink size={13} /> localhost:{project.devServer.port}
          </button>
        </div>
      )}
    </div>
  )
}
