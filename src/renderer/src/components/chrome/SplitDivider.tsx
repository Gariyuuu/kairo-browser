import { useRef, useState } from 'react'
import { X } from 'lucide-react'
import { useSplitState } from '@renderer/app/useSplitState'
import './SplitDivider.css'

export function SplitDivider(): React.JSX.Element | null {
  const split = useSplitState()
  const containerRef = useRef<HTMLDivElement | null>(null)
  const [dragging, setDragging] = useState(false)

  if (!split) return null

  function onMouseDown(e: React.MouseEvent): void {
    e.preventDefault()
    setDragging(true)
    const body = (e.currentTarget as HTMLElement).parentElement
    if (!body) return
    const rect = body.getBoundingClientRect()

    function onMove(ev: MouseEvent): void {
      const ratio = Math.min(0.8, Math.max(0.2, (ev.clientX - rect.left) / rect.width))
      window.kairo?.tabs.openSplit(split!.secondaryTabId, ratio)
    }
    function onUp(): void {
      setDragging(false)
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup', onUp)
    }
    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onUp)
  }

  return (
    <div
      ref={containerRef}
      className={`kairo-split-divider${dragging ? ' kairo-split-divider--dragging' : ''}`}
      style={{ left: `${split.ratio * 100}%` }}
      onMouseDown={onMouseDown}
    >
      <button
        className="kairo-split-divider__close"
        aria-label="Close split view"
        onClick={(e) => {
          e.stopPropagation()
          window.kairo?.tabs.closeSplit()
        }}
      >
        <X size={11} />
      </button>
    </div>
  )
}
