import { NewTabPage } from '@renderer/home/NewTabPage'
import { HistoryPage } from '@renderer/internal/HistoryPage'
import { BookmarksPage } from '@renderer/internal/BookmarksPage'
import { DownloadsPage } from '@renderer/internal/DownloadsPage'
import { NotFoundPage } from '@renderer/internal/NotFoundPage'
import { BlockedPage } from '@renderer/internal/BlockedPage'
import { ProjectOrbitPage } from '@renderer/projects/ProjectOrbitPage'

const PAGES: Record<string, () => React.JSX.Element> = {
  home: NewTabPage,
  history: HistoryPage,
  bookmarks: BookmarksPage,
  downloads: DownloadsPage,
  projects: ProjectOrbitPage,
  blocked: BlockedPage
}

export function InternalRouter(): React.JSX.Element {
  const Page = PAGES[window.location.hostname] ?? NotFoundPage
  return <Page />
}
