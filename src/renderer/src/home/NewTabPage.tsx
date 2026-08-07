import { useEffect, useState } from 'react'
import { Clock, Star } from 'lucide-react'
import type { HistoryEntry, BookmarkEntry } from '@shared/types/storage'
import { useActiveTabNavigate } from '@renderer/internal/useActiveTabNavigate'
import { useClock } from './useClock'
import { QUICK_LINKS } from './quickLinks'
import './NewTabPage.css'

function greeting(hour: number): string {
  if (hour < 5) return 'Late night'
  if (hour < 12) return 'Good morning'
  if (hour < 18) return 'Good afternoon'
  return 'Good evening'
}

export function NewTabPage(): React.JSX.Element {
  const now = useClock()
  const navigate = useActiveTabNavigate()
  const [query, setQuery] = useState('')
  const [recent, setRecent] = useState<HistoryEntry[]>([])
  const [bookmarks, setBookmarks] = useState<BookmarkEntry[]>([])

  useEffect(() => {
    window.kairo?.history.getRecent(6).then(setRecent)
    window.kairo?.bookmarks.getAll().then((all) => setBookmarks(all.slice(0, 6)))
  }, [])

  return (
    <div className="kairo-newtab">
      <div className="kairo-newtab__top">
        <span className="kairo-newtab__clock">
          {now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </span>
        <span className="kairo-newtab__date">
          {now.toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' })}
        </span>
      </div>

      <div className="kairo-newtab__center">
        <h1 className="kairo-newtab__greeting">{greeting(now.getHours())}</h1>

        <form
          className="kairo-newtab__search"
          onSubmit={(e) => {
            e.preventDefault()
            if (query.trim()) navigate(query)
          }}
        >
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search, open a project, ask AI, or enter a command..."
          />
        </form>

        <div className="kairo-newtab__quicklinks">
          {QUICK_LINKS.map((link) => (
            <button key={link.url} onClick={() => navigate(link.url)}>
              {link.label}
            </button>
          ))}
        </div>
      </div>

      <div className="kairo-newtab__modules">
        <section className="kairo-newtab__module">
          <h2>
            <Clock size={13} /> Recent
          </h2>
          {recent.length === 0 && <p className="kairo-newtab__empty">Nothing visited yet.</p>}
          <ul>
            {recent.map((entry) => (
              <li key={entry.id} onClick={() => navigate(entry.url)}>
                {entry.favicon ? <img src={entry.favicon} alt="" /> : <span className="kairo-newtab__dot" />}
                <span>{entry.title || entry.url}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="kairo-newtab__module">
          <h2>
            <Star size={13} /> Favorites
          </h2>
          {bookmarks.length === 0 && (
            <p className="kairo-newtab__empty">Star a page to pin it here.</p>
          )}
          <ul>
            {bookmarks.map((entry) => (
              <li key={entry.url} onClick={() => navigate(entry.url)}>
                {entry.favicon ? <img src={entry.favicon} alt="" /> : <span className="kairo-newtab__dot" />}
                <span>{entry.title || entry.url}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  )
}
