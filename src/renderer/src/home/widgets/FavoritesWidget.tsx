import { useEffect, useState } from 'react'
import type { BookmarkEntry } from '@shared/types/storage'
import { useActiveTabNavigate } from '@renderer/internal/useActiveTabNavigate'

export function FavoritesWidget(): React.JSX.Element {
  const navigate = useActiveTabNavigate()
  const [bookmarks, setBookmarks] = useState<BookmarkEntry[]>([])

  useEffect(() => {
    window.kairo?.bookmarks.getAll().then((all) => setBookmarks(all.slice(0, 6)))
  }, [])

  if (bookmarks.length === 0) {
    return <p className="kairo-newtab__empty">Star a page to pin it here.</p>
  }

  return (
    <ul>
      {bookmarks.map((entry) => (
        <li key={entry.url} onClick={() => navigate(entry.url)}>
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
