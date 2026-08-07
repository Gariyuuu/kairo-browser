import { useEffect, useState } from 'react'
import { FolderOpen } from 'lucide-react'
import type { DownloadEntry } from '@shared/types/storage'
import { formatBytes } from '@renderer/utils/formatBytes'
import './internal.css'
import './DownloadsPage.css'

export function DownloadsPage(): React.JSX.Element {
  const [entries, setEntries] = useState<DownloadEntry[]>([])

  useEffect(() => {
    window.kairo?.downloads.getAll().then(setEntries)
    return window.kairo?.downloads.onStateChanged(setEntries)
  }, [])

  return (
    <div className="kairo-page">
      <div className="kairo-page__header">
        <h1 className="kairo-page__title">Downloads</h1>
        <p className="kairo-page__subtitle">{entries.length} files</p>
      </div>

      {entries.length === 0 && <div className="kairo-page__empty">No downloads yet.</div>}

      <div className="kairo-list">
        {entries.map((entry) => {
          const progress =
            entry.totalBytes > 0 ? Math.min(1, entry.receivedBytes / entry.totalBytes) : null
          return (
            <div
              className="kairo-list__row kairo-download"
              key={entry.id}
              onClick={() => window.kairo?.downloads.open(entry.path)}
            >
              <div className="kairo-download__info">
                <span className="kairo-list__title">{entry.filename}</span>
                <span className="kairo-download__meta">
                  {entry.status === 'progressing' && progress !== null
                    ? `${formatBytes(entry.receivedBytes)} of ${formatBytes(entry.totalBytes)} — ${Math.round(progress * 100)}%`
                    : entry.status === 'completed'
                      ? formatBytes(entry.totalBytes)
                      : entry.status}
                </span>
                {entry.status === 'progressing' && progress !== null && (
                  <div className="kairo-download__bar">
                    <div
                      className="kairo-download__bar-fill"
                      style={{ width: `${progress * 100}%` }}
                    />
                  </div>
                )}
              </div>
              <button
                className="kairo-list__action"
                aria-label="Show in Finder"
                onClick={(e) => {
                  e.stopPropagation()
                  window.kairo?.downloads.showInFolder(entry.path)
                }}
              >
                <FolderOpen size={14} />
              </button>
            </div>
          )
        })}
      </div>
    </div>
  )
}
