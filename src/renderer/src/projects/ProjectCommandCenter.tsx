import { useState } from 'react'
import {
  Bot,
  Clipboard,
  Code2,
  Folder,
  Terminal,
  X
} from 'lucide-react'
import type { ProjectInfo } from '@shared/types/projects'
import { CATEGORY_COLORS } from './categoryStyle'
import { OverviewTab } from './tabs/OverviewTab'
import { GitTab } from './tabs/GitTab'
import { DevServerTab } from './tabs/DevServerTab'
import { NotesTab } from './tabs/NotesTab'
import { LinksTab } from './tabs/LinksTab'
import { ActivityTab } from './tabs/ActivityTab'
import { CommandsTab } from './tabs/CommandsTab'
import './ProjectCommandCenter.css'

const TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'git', label: 'Git' },
  { id: 'dev-server', label: 'Dev Server' },
  { id: 'notes', label: 'Notes' },
  { id: 'links', label: 'Links' },
  { id: 'activity', label: 'Activity' },
  { id: 'commands', label: 'Commands' }
] as const

type TabId = (typeof TABS)[number]['id']

export function ProjectCommandCenter({
  project,
  onClose
}: {
  project: ProjectInfo
  onClose: () => void
}): React.JSX.Element {
  const [tab, setTab] = useState<TabId>('overview')
  const color = project.override.color ?? CATEGORY_COLORS[project.category]

  return (
    <div className="kairo-cc-backdrop" onClick={onClose}>
      <div
        className="kairo-cc"
        onClick={(e) => e.stopPropagation()}
        style={{ '--card-accent': color } as React.CSSProperties}
      >
        <div className="kairo-cc__header">
          <div className="kairo-cc__title">
            <span className="kairo-cc__dot" />
            <div>
              <h2>{project.name}</h2>
              <p>
                {project.category}
                {project.framework ? ` · ${project.framework}` : ''}
                {project.override.status ? ` · ${project.override.status}` : ''}
              </p>
            </div>
          </div>
          <button className="kairo-cc__close" onClick={onClose} aria-label="Close">
            <X size={16} />
          </button>
        </div>

        <div className="kairo-cc__actions">
          <button onClick={() => window.kairo?.projects.openFolder(project.path)}>
            <Folder size={13} /> Folder
          </button>
          <button onClick={() => window.kairo?.projects.openInVSCode(project.path)}>
            <Code2 size={13} /> VS Code
          </button>
          <button onClick={() => window.kairo?.projects.openTerminal(project.path)}>
            <Terminal size={13} /> Terminal
          </button>
          <button onClick={() => window.kairo?.projects.launchClaudeCode(project.path)}>
            <Bot size={13} /> Claude Code
          </button>
          <button onClick={() => window.kairo?.projects.copyContext(project)}>
            <Clipboard size={13} /> Copy Context
          </button>
        </div>

        <div className="kairo-cc__tabs">
          {TABS.map((t) => (
            <button
              key={t.id}
              className={`kairo-cc__tab${tab === t.id ? ' kairo-cc__tab--active' : ''}`}
              onClick={() => setTab(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="kairo-cc__body">
          {tab === 'overview' && <OverviewTab project={project} />}
          {tab === 'git' && <GitTab project={project} />}
          {tab === 'dev-server' && <DevServerTab project={project} />}
          {tab === 'notes' && <NotesTab project={project} />}
          {tab === 'links' && <LinksTab project={project} />}
          {tab === 'activity' && <ActivityTab project={project} />}
          {tab === 'commands' && <CommandsTab project={project} />}
        </div>
      </div>
    </div>
  )
}
