import { useEffect, useState } from 'react'
import { Lock, Star } from 'lucide-react'
import type { TabState } from '@shared/types/tabs'
import './URLBar.css'

interface Props {
  tab: TabState | null
  onNavigate: (input: string) => void
}

export function URLBar({ tab, onNavigate }: Props): React.JSX.Element {
  const [draft, setDraft] = useState('')
  const [editing, setEditing] = useState(false)
  const [bookmarked, setBookmarked] = useState(false)

  const isHome = tab?.url === 'kairo://home' || tab?.url === 'kairo://home/'
  const displayUrl = tab?.url && !isHome ? tab.url : ''

  useEffect(() => {
    if (!editing) setDraft(displayUrl)
  }, [displayUrl, editing])

  useEffect(() => {
    if (!displayUrl || !window.kairo) {
      setBookmarked(false)
      return
    }
    window.kairo.bookmarks.isBookmarked(displayUrl).then(setBookmarked)
  }, [displayUrl])

  async function toggleBookmark(): Promise<void> {
    if (!displayUrl || !window.kairo || !tab) return
    if (bookmarked) {
      await window.kairo.bookmarks.remove(displayUrl)
      setBookmarked(false)
    } else {
      await window.kairo.bookmarks.add(displayUrl, tab.title, tab.favicon)
      setBookmarked(true)
    }
  }

  const isSecure = displayUrl.startsWith('https://') || displayUrl.startsWith('kairo://')

  return (
    <form
      className="kairo-urlbar"
      data-tour="url-bar"
      onSubmit={(e) => {
        e.preventDefault()
        onNavigate(draft)
        setEditing(false)
        ;(document.activeElement as HTMLElement | null)?.blur()
      }}
    >
      {displayUrl && (
        <Lock size={12} className={`kairo-urlbar__lock${isSecure ? '' : ' kairo-urlbar__lock--insecure'}`} />
      )}
      <input
        id="kairo-url-input"
        className="kairo-urlbar__input"
        value={draft}
        placeholder="Search, open a project, ask AI, or enter a command..."
        onFocus={(e) => {
          setEditing(true)
          e.currentTarget.select()
        }}
        onBlur={() => setEditing(false)}
        onChange={(e) => setDraft(e.target.value)}
      />
      {displayUrl && (
        <button
          type="button"
          className={`kairo-urlbar__star${bookmarked ? ' kairo-urlbar__star--active' : ''}`}
          aria-label={bookmarked ? 'Remove bookmark' : 'Add bookmark'}
          onClick={toggleBookmark}
        >
          <Star size={14} fill={bookmarked ? 'currentColor' : 'none'} />
        </button>
      )}
    </form>
  )
}
