import { useRef, useState } from 'react'
import { Plus, Volume2, VolumeX, X } from 'lucide-react'
import type { TabState } from '@shared/types/tabs'
import { useTabsStore } from '@renderer/app/useTabsStore'
import { ContextMenu, useContextMenu } from './ContextMenu'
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
  const { menu, open, close } = useContextMenu()
  const [dragId, setDragId] = useState<string | null>(null)
  const dragOverId = useRef<string | null>(null)

  function handleDrop(targetId: string): void {
    if (!dragId || dragId === targetId) return
    const ids = tabs.map((t) => t.id)
    const from = ids.indexOf(dragId)
    const to = ids.indexOf(targetId)
    if (from === -1 || to === -1) return
    ids.splice(to, 0, ...ids.splice(from, 1))
    window.kairo?.tabs.reorder(ids)
  }

  return (
    <div className="kairo-tabbar">
      <div className="kairo-tabbar__drag-spacer" />
      <div className="kairo-tabbar__tabs">
        {tabs.map((tab) => (
          <div
            key={tab.id}
            className={`kairo-tab${tab.isActive ? ' kairo-tab--active' : ''}${dragId === tab.id ? ' kairo-tab--dragging' : ''}`}
            onClick={() => activateTab(tab.id)}
            onContextMenu={(e) =>
              open(e, [
                { label: 'New Tab', onClick: () => createTab() },
                { label: 'Duplicate Tab', onClick: () => window.kairo?.tabs.duplicate(tab.id) },
                { label: 'Reload', onClick: () => window.kairo?.tabs.reload(tab.id) },
                { separator: true },
                {
                  label: 'Close Other Tabs',
                  onClick: () => window.kairo?.tabs.closeOthers(tab.id)
                },
                { separator: true },
                { label: 'Close Tab', onClick: () => closeTab(tab.id), danger: true }
              ])
            }
            role="tab"
            aria-selected={tab.isActive}
            tabIndex={0}
            draggable
            onDragStart={() => setDragId(tab.id)}
            onDragEnd={() => setDragId(null)}
            onDragOver={(e) => {
              e.preventDefault()
              dragOverId.current = tab.id
            }}
            onDrop={() => handleDrop(tab.id)}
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
      <button className="kairo-tabbar__new" aria-label="New tab" onClick={() => createTab()}>
        <Plus size={15} />
      </button>

      {menu && <ContextMenu x={menu.x} y={menu.y} items={menu.items} onClose={close} />}
    </div>
  )
}
