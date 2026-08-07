import { NewTabPage } from '@renderer/home/NewTabPage'
import { HistoryPage } from '@renderer/internal/HistoryPage'
import { BookmarksPage } from '@renderer/internal/BookmarksPage'
import { DownloadsPage } from '@renderer/internal/DownloadsPage'
import { NotFoundPage } from '@renderer/internal/NotFoundPage'

const PAGES: Record<string, () => React.JSX.Element> = {
  home: NewTabPage,
  history: HistoryPage,
  bookmarks: BookmarksPage,
  downloads: DownloadsPage
}

export function InternalRouter(): React.JSX.Element {
  const Page = PAGES[window.location.hostname] ?? NotFoundPage
  return <Page />
}
