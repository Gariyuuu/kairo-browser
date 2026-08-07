import { Copy } from 'lucide-react'
import type { ProjectInfo } from '@shared/types/projects'
import './CommandsTab.css'
import './tabs.css'

export function CommandsTab({ project }: { project: ProjectInfo }): React.JSX.Element {
  const entries = Object.entries(project.scripts)
  const pm = project.packageManager ?? 'npm'

  if (entries.length === 0) {
    return <p className="kairo-tab-empty">No package.json scripts found.</p>
  }

  return (
    <ul className="kairo-commands">
      {entries.map(([name, command]) => {
        const runLine = `${pm} run ${name}`
        return (
          <li key={name}>
            <div className="kairo-commands__info">
              <span className="kairo-commands__name">{runLine}</span>
              <span className="kairo-commands__raw">{command}</span>
            </div>
            <button
              aria-label={`Copy ${runLine}`}
              onClick={() => navigator.clipboard.writeText(runLine)}
            >
              <Copy size={12} />
            </button>
          </li>
        )
      })}
    </ul>
  )
}
