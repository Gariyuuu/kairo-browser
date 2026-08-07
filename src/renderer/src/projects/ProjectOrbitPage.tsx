import { useMemo, useState } from 'react'
import { RefreshCw, Search } from 'lucide-react'
import type { ProjectCategory, ProjectInfo } from '@shared/types/projects'
import { useProjects } from './useProjects'
import { ProjectCard } from './ProjectCard'
import { ProjectCommandCenter } from './ProjectCommandCenter'
import './ProjectOrbitPage.css'

export function ProjectOrbitPage(): React.JSX.Element {
  const { projects, loading, rescan } = useProjects()
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<ProjectCategory | 'All' | 'Favorites'>('All')
  const [selected, setSelected] = useState<ProjectInfo | null>(null)

  const categoriesPresent = useMemo(
    () => Array.from(new Set(projects.map((p) => p.category))).sort(),
    [projects]
  )

  const filtered = useMemo(() => {
    return projects
      .filter((p) => {
        if (category === 'Favorites') return p.override.favorite
        if (category !== 'All') return p.category === category
        return true
      })
      .filter((p) => p.name.toLowerCase().includes(query.toLowerCase()))
      .sort((a, b) => {
        if (a.override.favorite !== b.override.favorite) return a.override.favorite ? -1 : 1
        return b.lastModified - a.lastModified
      })
  }, [projects, category, query])

  // Keep the open Command Center in sync with fresh data after a rescan/override change.
  const selectedLive = selected ? (projects.find((p) => p.path === selected.path) ?? selected) : null

  return (
    <div className="kairo-orbit">
      <div className="kairo-orbit__header">
        <div>
          <h1>Project Orbit</h1>
          <p>{projects.length} projects discovered in ~/Projects</p>
        </div>
        <button className="kairo-orbit__rescan" onClick={rescan} disabled={loading}>
          <RefreshCw size={13} className={loading ? 'kairo-orbit__spin' : ''} />
          Rescan
        </button>
      </div>

      <div className="kairo-orbit__toolbar">
        <div className="kairo-orbit__search">
          <Search size={13} />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search projects..."
          />
        </div>
        <div className="kairo-orbit__filters">
          {(['All', 'Favorites', ...categoriesPresent] as const).map((c) => (
            <button
              key={c}
              className={`kairo-orbit__filter${category === c ? ' kairo-orbit__filter--active' : ''}`}
              onClick={() => setCategory(c)}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      {!loading && filtered.length === 0 && (
        <div className="kairo-orbit__empty">
          {projects.length === 0
            ? 'No projects found in ~/Projects.'
            : 'No projects match your search.'}
        </div>
      )}

      <div className="kairo-orbit__grid">
        {filtered.map((project) => (
          <ProjectCard key={project.path} project={project} onOpen={() => setSelected(project)} />
        ))}
      </div>

      {selectedLive && (
        <ProjectCommandCenter project={selectedLive} onClose={() => setSelected(null)} />
      )}
    </div>
  )
}
