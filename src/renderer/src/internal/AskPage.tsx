import { AIChatPanel } from '@renderer/ai/AIChatPanel'
import './AskPage.css'

/**
 * kairo://ask — a standalone full-tab version of the same chat UI the
 * AISidebar overlay uses. No page-context sharing here: this page *is* a
 * tab itself, so there's no "other currently browsed page" to share
 * without extra cross-tab plumbing that Phase 10 doesn't build.
 */
export function AskPage(): React.JSX.Element {
  return (
    <div className="kairo-ask-page">
      <div className="kairo-ask-page__panel">
        <AIChatPanel allowPageContext={false} />
      </div>
    </div>
  )
}
