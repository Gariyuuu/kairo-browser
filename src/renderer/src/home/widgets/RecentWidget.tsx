import { useEffect, useState } from 'react'
import type { HistoryEntry } from '@shared/types/storage'
import { useActiveTabNavigate } from '@renderer/internal/useActiveTabNavigate'

export function RecentWidget(): React.JSX.Element {
  const navigate = useActiveTabNavigate()
  const [recent, setRecent] = useState<HistoryEntry[]>([])

  useEffect(() => {
    window.kairo?.history.getRecent(6).then(setRecent)
  }, [])

  if (recent.length === 0) return <p className="kairo-newtab__empty">Nothing visited yet.</p>

  return (
    <ul>
      {recent.map((entry) => (
        <li key={entry.id} onClick={() => navigate(entry.url)}>
          {entry.favicon ? (
            <img src={entry.favicon} alt="" />
          ) : (
            <span className="kairo-newtab__dot" />
          )}
          <span>{entry.title || entry.url}</span>
        </li>
      ))}
    </ul>
  )
}
