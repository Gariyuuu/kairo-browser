import { useEffect, useState } from 'react'
import { ExternalLink, Play, Square } from 'lucide-react'
import type { ProjectInfo } from '@shared/types/projects'
import './tabs.css'
import './DevServerTab.css'

export function DevServerTab({ project }: { project: ProjectInfo }): React.JSX.Element {
  const [log, setLog] = useState<string[]>([])
  const [pending, setPending] = useState(false)
  const script = project.scripts.dev ? 'dev' : project.scripts.start ? 'start' : null

  useEffect(() => {
    if (!project.devServer.running) {
      setLog([])
      return
    }
    let cancelled = false
    const poll = (): void => {
      window.kairo?.projects.getDevServerLog(project.path).then((lines) => {
        if (!cancelled) setLog(lines)
      })
    }
    poll()
    const id = window.setInterval(poll, 1500)
    return () => {
      cancelled = true
      window.clearInterval(id)
    }
  }, [project.devServer.running, project.path])

  async function start(): Promise<void> {
    setPending(true)
    await window.kairo?.projects.startDevServer(
      project.path,
      project.packageManager,
      project.scripts
    )
    setPending(false)
  }

  async function stop(): Promise<void> {
    setPending(true)
    await window.kairo?.projects.stopDevServer(project.path)
    setPending(false)
  }

  if (!script) {
    return (
      <p className="kairo-tab-empty">
        No &quot;dev&quot; or &quot;start&quot; script found in package.json — nothing to run here.
      </p>
    )
  }

  return (
    <div>
      <div className="kairo-tab-section">
        <dl className="kairo-tab-kv">
          <div className="kairo-tab-kv__row">
            <dt>Status</dt>
            <dd className={project.devServer.running ? 'kairo-devserver__on' : ''}>
              {project.devServer.running ? 'Running' : 'Stopped'}
            </dd>
          </div>
          <div className="kairo-tab-kv__row">
            <dt>Script</dt>
            <dd>
              {project.packageManager ?? 'npm'} run {project.devServer.script ?? script}
            </dd>
          </div>
          {project.devServer.running && project.devServer.port && (
            <div className="kairo-tab-kv__row">
              <dt>Port</dt>
              <dd>{project.devServer.port}</dd>
            </div>
          )}
        </dl>
      </div>

      <div className="kairo-devserver__actions">
        {project.devServer.running ? (
          <button className="kairo-tab-btn" onClick={stop} disabled={pending}>
            <Square size={13} /> Stop server
          </button>
        ) : (
          <button className="kairo-tab-btn kairo-tab-btn--accent" onClick={start} disabled={pending}>
            <Play size={13} /> Start server
          </button>
        )}
        {project.devServer.running && project.devServer.port && (
          <button
            className="kairo-tab-btn"
            onClick={() => window.kairo?.projects.openLocalhost(project.devServer.port)}
          >
            <ExternalLink size={13} /> Open localhost:{project.devServer.port}
          </button>
        )}
      </div>

      {project.devServer.running && (
        <div className="kairo-tab-section">
          <p className="kairo-tab-section__label">Output</p>
          <pre className="kairo-devserver__log">
            {log.length > 0 ? log.join('\n') : 'Waiting for output...'}
          </pre>
        </div>
      )}
    </div>
  )
}
