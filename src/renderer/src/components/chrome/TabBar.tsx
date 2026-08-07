import { Plus, Volume2, VolumeX, X } from 'lucide-react'
import type { TabState } from '@shared/types/tabs'
import { useTabsStore } from '@renderer/app/useTabsStore'
import './TabBar.css'

function TabFavicon({ tab }: { tab: TabState }): React.JSX.Element {
  if (tab.isLoading) return <span className="kairo-tab__spinner" />
  if (tab.favicon) return <img className="kairo-tab__favicon" src={tab.favicon} alt="" />
  return <span className="kairo-tab__favicon kairo-tab__favicon--placeholder" />
}

export function TabBar(): React.JSX.Element {
  const tabs = useTabsStore((s) => s.tabs)
  const activateTab = useTabsStore((s) => s.activateTab)
  const closeTab = useTabsStore((s) => s.closeTab)
  const createTab = useTabsStore((s) => s.createTab)

  return (
    <div className="kairo-tabbar">
      <div className="kairo-tabbar__drag-spacer" />
      <div className="kairo-tabbar__tabs">
        {tabs.map((tab) => (
          <div
            key={tab.id}
            className={`kairo-tab${tab.isActive ? ' kairo-tab--active' : ''}`}
            onClick={() => activateTab(tab.id)}
            role="tab"
            aria-selected={tab.isActive}
            tabIndex={0}
          >
            <TabFavicon tab={tab} />
            <span className="kairo-tab__title">{tab.title || 'New Tab'}</span>
            {tab.isAudioPlaying && (
              <span className="kairo-tab__audio">
                {tab.isMuted ? <VolumeX size={12} /> : <Volume2 size={12} />}
              </span>
            )}
            <button
              className="kairo-tab__close"
              aria-label="Close tab"
              onClick={(e) => {
                e.stopPropagation()
                closeTab(tab.id)
              }}
            >
              <X size={12} />
            </button>
          </div>
        ))}
      </div>
      <button
        className="kairo-tabbar__new"
        aria-label="New tab"
        onClick={() => createTab()}
      >
        <Plus size={15} />
      </button>
    </div>
  )
}
