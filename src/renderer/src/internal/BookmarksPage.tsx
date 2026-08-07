import { useEffect, useState } from 'react'
import { Trash2 } from 'lucide-react'
import type { BookmarkEntry } from '@shared/types/storage'
import { useActiveTabNavigate } from './useActiveTabNavigate'
import './internal.css'

export function BookmarksPage(): React.JSX.Element {
  const [entries, setEntries] = useState<BookmarkEntry[]>([])
  const navigate = useActiveTabNavigate()

  useEffect(() => {
    window.kairo?.bookmarks.getAll().then(setEntries)
  }, [])

  async function remove(url: string): Promise<void> {
    await window.kairo?.bookmarks.remove(url)
    setEntries((prev) => prev.filter((e) => e.url !== url))
  }

  return (
    <div className="kairo-page">
      <div className="kairo-page__header">
        <h1 className="kairo-page__title">Bookmarks</h1>
        <p className="kairo-page__subtitle">{entries.length} saved pages</p>
      </div>

      {entries.length === 0 && (
        <div className="kairo-page__empty">
          No bookmarks yet — click the star in the address bar to save a page.
        </div>
      )}

      <div className="kairo-list">
        {entries.map((entry) => (
          <div className="kairo-list__row" key={entry.url} onClick={() => navigate(entry.url)}>
            {entry.favicon ? (
              <img className="kairo-list__favicon" src={entry.favicon} alt="" />
            ) : (
              <span className="kairo-list__favicon" />
            )}
            <span className="kairo-list__title">{entry.title || entry.url}</span>
            <button
              className="kairo-list__action"
              aria-label="Remove bookmark"
              onClick={(e) => {
                e.stopPropagation()
                remove(entry.url)
              }}
            >
              <Trash2 size={13} />
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}
