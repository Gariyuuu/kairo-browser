import { useEffect, useState } from 'react'
import { Home, Orbit } from 'lucide-react'
import { QUICK_LINKS } from '@renderer/home/quickLinks'
import { useTabsStore } from '@renderer/app/useTabsStore'
import { AppearancePopover } from './AppearancePopover'
import { WorkspacePills } from './WorkspacePills'
import { VerticalTabList } from './VerticalTabList'
import './Sidebar.css'

/**
 * Renders null (zero width) when collapsed rather than a thin icon rail:
 * the collapsed width main process uses for tab bounds is 0px (see
 * shared/constants/layout.ts), so a tab's WebContentsView spans the full
 * window and would cover any strip drawn here anyway. The expand toggle
 * lives in the Toolbar instead, since that row is never covered by tab
 * content.
 */
export function Sidebar({
  layout
}: {
  layout: 'horizontal' | 'vertical'
}): React.JSX.Element | null {
  const activeTab = useTabsStore((s) => s.activeTab)
  const navigate = useTabsStore((s) => s.navigate)
  const createTab = useTabsStore((s) => s.createTab)
  const [collapsed, setCollapsed] = useState(false)

  useEffect(() => {
    window.kairo?.settings.get().then((s) => setCollapsed(s.sidebarCollapsed))
    return window.kairo?.settings.onChanged((s) => setCollapsed(s.sidebarCollapsed))
  }, [])

  function open(url: string): void {
    if (activeTab) navigate(activeTab.id, url)
    else createTab(url)
  }

  if (collapsed) return null

  return (
    <div className="kairo-sidebar">
      {layout === 'vertical' && (
        <>
          <WorkspacePills />
          <VerticalTabList />
        </>
      )}

      <nav className="kairo-sidebar__section">
        <button className="kairo-sidebar__item" onClick={() => open('kairo://home')}>
          <Home size={15} />
          <span>Home</span>
        </button>
        <button className="kairo-sidebar__item" onClick={() => open('kairo://projects')}>
          <Orbit size={15} />
          <span>Project Orbit</span>
        </button>
      </nav>

      <p className="kairo-sidebar__label">Pinned</p>
      <nav className="kairo-sidebar__section">
        {QUICK_LINKS.map((link) => (
          <button key={link.url} className="kairo-sidebar__item" onClick={() => open(link.url)}>
            <span className="kairo-sidebar__dot" />
            <span>{link.label}</span>
          </button>
        ))}
      </nav>

      <div className="kairo-sidebar__footer">
        <AppearancePopover collapsed={false} />
      </div>
    </div>
  )
}
