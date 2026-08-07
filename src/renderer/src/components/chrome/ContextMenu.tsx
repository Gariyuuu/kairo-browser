import { useEffect, useRef, useState, type ReactNode } from 'react'
import './ContextMenu.css'

export interface ContextMenuItem {
  label: string
  onClick: () => void
  danger?: boolean
}

export type ContextMenuEntry = ContextMenuItem | { separator: true }

interface MenuState {
  x: number
  y: number
  items: ContextMenuEntry[]
}

export function useContextMenu(): {
  menu: MenuState | null
  open: (e: React.MouseEvent, items: ContextMenuEntry[]) => void
  close: () => void
} {
  const [menu, setMenu] = useState<MenuState | null>(null)

  function open(e: React.MouseEvent, items: ContextMenuEntry[]): void {
    e.preventDefault()
    e.stopPropagation()
    setMenu({ x: e.clientX, y: e.clientY, items })
  }

  return { menu, open, close: () => setMenu(null) }
}

export function ContextMenu({
  x,
  y,
  items,
  onClose
}: {
  x: number
  y: number
  items: ContextMenuEntry[]
  onClose: () => void
}): ReactNode {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    function onPointerDown(e: MouseEvent): void {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose()
    }
    function onKeyDown(e: KeyboardEvent): void {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('mousedown', onPointerDown)
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('mousedown', onPointerDown)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [onClose])

  const clampedX = Math.min(x, window.innerWidth - 200)
  const clampedY = Math.min(y, window.innerHeight - items.length * 30 - 16)

  return (
    <div
      ref={ref}
      className="kairo-context-menu"
      style={{ left: clampedX, top: clampedY }}
      role="menu"
    >
      {items.map((item, i) =>
        'separator' in item ? (
          <div className="kairo-context-menu__separator" key={`sep-${i}`} />
        ) : (
          <button
            key={item.label}
            className={`kairo-context-menu__item${item.danger ? ' kairo-context-menu__item--danger' : ''}`}
            role="menuitem"
            onClick={() => {
              item.onClick()
              onClose()
            }}
          >
            {item.label}
          </button>
        )
      )}
    </div>
  )
}
