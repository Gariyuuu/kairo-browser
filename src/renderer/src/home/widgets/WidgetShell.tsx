import { GripVertical, X } from 'lucide-react'
import type { WidgetDefinition } from './registry'

interface Props {
  widget: WidgetDefinition
  editMode: boolean
  isDragging: boolean
  onRemove: () => void
  onDragStart: () => void
  onDragEnd: () => void
  onDragOver: (e: React.DragEvent) => void
  onDrop: () => void
}

export function WidgetShell({
  widget,
  editMode,
  isDragging,
  onRemove,
  onDragStart,
  onDragEnd,
  onDragOver,
  onDrop
}: Props): React.JSX.Element {
  const Icon = widget.icon
  const Widget = widget.Component

  return (
    <section
      className={`kairo-newtab__module${editMode ? ' kairo-newtab__module--editing' : ''}${isDragging ? ' kairo-newtab__module--dragging' : ''}`}
      draggable={editMode}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      onDragOver={onDragOver}
      onDrop={onDrop}
    >
      <h2>
        {editMode && <GripVertical size={13} className="kairo-newtab__grip" />}
        <Icon size={13} />
        {widget.label}
        {editMode && (
          <button
            className="kairo-newtab__remove"
            aria-label={`Remove ${widget.label} widget`}
            onClick={onRemove}
          >
            <X size={12} />
          </button>
        )}
      </h2>
      <Widget />
    </section>
  )
}
