import { useEffect, useMemo, useState } from 'react'
import { Trash2 } from 'lucide-react'
import type { HistoryEntry } from '@shared/types/storage'
import { useActiveTabNavigate } from './useActiveTabNavigate'
import './internal.css'

function groupByDay(entries: HistoryEntry[]): Map<string, HistoryEntry[]> {
  const groups = new Map<string, HistoryEntry[]>()
  const today = new Date().toDateString()
  const yesterday = new Date(Date.now() - 86_400_000).toDateString()

  for (const entry of entries) {
    const day = new Date(entry.visitedAt).toDateString()
    const label = day === today ? 'Today' : day === yesterday ? 'Yesterday' : day
    const bucket = groups.get(label) ?? []
    bucket.push(entry)
    groups.set(label, bucket)
  }
  return groups
}

export function HistoryPage(): React.JSX.Element {
  const [entries, setEntries] = useState<HistoryEntry[]>([])
  const navigate = useActiveTabNavigate()

  useEffect(() => {
    window.kairo?.history.getRecent(300).then(setEntries)
  }, [])

  const groups = useMemo(() => groupByDay(entries), [entries])

  async function remove(id: number): Promise<void> {
    await window.kairo?.history.deleteEntry(id)
    setEntries((prev) => prev.filter((e) => e.id !== id))
  }

  return (
    <div className="kairo-page">
      <div className="kairo-page__header">
        <h1 className="kairo-page__title">History</h1>
        <p className="kairo-page__subtitle">{entries.length} pages visited</p>
      </div>

      {entries.length === 0 && <div className="kairo-page__empty">No history yet.</div>}

      {[...groups.entries()].map(([label, rows]) => (
        <div className="kairo-page__group" key={label}>
          <p className="kairo-page__group-label">{label}</p>
          <div className="kairo-list">
            {rows.map((entry) => (
              <div className="kairo-list__row" key={entry.id} onClick={() => navigate(entry.url)}>
                {entry.favicon ? (
                  <img className="kairo-list__favicon" src={entry.favicon} alt="" />
                ) : (
                  <span className="kairo-list__favicon" />
                )}
                <span className="kairo-list__title">{entry.title || entry.url}</span>
                <span className="kairo-list__meta">
                  {new Date(entry.visitedAt).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit'
                  })}
                </span>
                <button
                  className="kairo-list__action"
                  aria-label="Remove from history"
                  onClick={(e) => {
                    e.stopPropagation()
                    remove(entry.id)
                  }}
                >
                  <Trash2 size={13} />
                </button>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}
