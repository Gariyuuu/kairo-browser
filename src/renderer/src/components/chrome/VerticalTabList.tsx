import { useState } from 'react'
import { Moon, Pin, Plus, Volume2, VolumeX, X } from 'lucide-react'
import { useTabsStore } from '@renderer/app/useTabsStore'
import { ContextMenu, useContextMenu } from './ContextMenu'
import './VerticalTabList.css'

export function VerticalTabList(): React.JSX.Element {
  const tabs = useTabsStore((s) => s.tabs)
  const activateTab = useTabsStore((s) => s.activateTab)
  const closeTab = useTabsStore((s) => s.closeTab)
  const createTab = useTabsStore((s) => s.createTab)
  const { menu, open, close } = useContextMenu()
  const [dragId, setDragId] = useState<string | null>(null)

  function handleDrop(targetId: string): void {
    if (!dragId || dragId === targetId) return
    const ids = tabs.map((t) => t.id)
    const from = ids.indexOf(dragId)
    const to = ids.indexOf(targetId)
    if (from === -1 || to === -1) return
    ids.splice(to, 0, ...ids.splice(from, 1))
    window.kairo?.tabs.reorder(ids)
  }

  const pinned = tabs.filter((t) => t.isPinned)
  const unpinned = tabs.filter((t) => !t.isPinned)

  function renderTab(tab: (typeof tabs)[number]): React.JSX.Element {
    return (
      <div
        key={tab.id}
        className={`kairo-vtab${tab.isActive ? ' kairo-vtab--active' : ''}${tab.isSleeping ? ' kairo-vtab--sleeping' : ''}${dragId === tab.id ? ' kairo-vtab--dragging' : ''}`}
        onClick={() => activateTab(tab.id)}
        onContextMenu={(e) =>
          open(e, [
            {
              label: tab.isPinned ? 'Unpin Tab' : 'Pin Tab',
              onClick: () => window.kairo?.tabs.setPinned(tab.id, !tab.isPinned)
            },
            { label: 'Duplicate Tab', onClick: () => window.kairo?.tabs.duplicate(tab.id) },
            {
              label: 'Sleep Tab',
              onClick: () => window.kairo?.tabs.sleep(tab.id)
            },
            { separator: true },
            {
              label: 'Close Other Tabs',
              onClick: () => window.kairo?.tabs.closeOthers(tab.id)
            },
            { separator: true },
            { label: 'Close Tab', onClick: () => closeTab(tab.id), danger: true }
          ])
        }
        draggable
        onDragStart={() => setDragId(tab.id)}
        onDragEnd={() => setDragId(null)}
        onDragOver={(e) => e.preventDefault()}
        onDrop={() => handleDrop(tab.id)}
      >
        {tab.isSleeping ? (
          <Moon size={12} className="kairo-vtab__sleep-icon" />
        ) : tab.favicon ? (
          <img className="kairo-vtab__favicon" src={tab.favicon} alt="" />
        ) : (
          <span className="kairo-vtab__favicon kairo-vtab__favicon--placeholder" />
        )}
        <span className="kairo-vtab__title">{tab.title || 'New Tab'}</span>
        {tab.isPinned && <Pin size={10} className="kairo-vtab__pin" />}
        {tab.isAudioPlaying && (
          <span className="kairo-vtab__audio">
            {tab.isMuted ? <VolumeX size={11} /> : <Volume2 size={11} />}
          </span>
        )}
        <button
          className="kairo-vtab__close"
          aria-label="Close tab"
          onClick={(e) => {
            e.stopPropagation()
            closeTab(tab.id)
          }}
        >
          <X size={11} />
        </button>
      </div>
    )
  }

  return (
    <div className="kairo-vtablist">
      {pinned.length > 0 && <div className="kairo-vtablist__group">{pinned.map(renderTab)}</div>}
      <div className="kairo-vtablist__group">{unpinned.map(renderTab)}</div>
      <button className="kairo-vtablist__new" onClick={() => createTab()}>
        <Plus size={13} />
        <span>New Tab</span>
      </button>

      {menu && <ContextMenu x={menu.x} y={menu.y} items={menu.items} onClose={close} />}
    </div>
  )
}
