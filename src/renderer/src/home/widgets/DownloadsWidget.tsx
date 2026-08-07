import { useEffect, useState } from 'react'
import type { DownloadEntry } from '@shared/types/storage'
import { formatBytes } from '@renderer/utils/formatBytes'

export function DownloadsWidget(): React.JSX.Element {
  const [downloads, setDownloads] = useState<DownloadEntry[]>([])

  useEffect(() => {
    window.kairo?.downloads.getAll().then((all) => setDownloads(all.slice(0, 6)))
    return window.kairo?.downloads.onStateChanged((all) => setDownloads(all.slice(0, 6)))
  }, [])

  if (downloads.length === 0) return <p className="kairo-newtab__empty">No downloads yet.</p>

  return (
    <ul>
      {downloads.map((entry) => (
        <li key={entry.id} onClick={() => window.kairo?.downloads.open(entry.path)}>
          <span className="kairo-newtab__dot" />
          <span>{entry.filename}</span>
          <span className="kairo-newtab__meta">
            {entry.status === 'progressing'
              ? `${Math.round((entry.receivedBytes / Math.max(entry.totalBytes, 1)) * 100)}%`
              : formatBytes(entry.totalBytes)}
          </span>
        </li>
      ))}
    </ul>
  )
}
