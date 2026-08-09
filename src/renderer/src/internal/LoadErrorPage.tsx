import { RefreshCw, WifiOff } from 'lucide-react'
import { useActiveTabNavigate } from './useActiveTabNavigate'
import './internal.css'
import './LoadErrorPage.css'

/**
 * kairo://load-error — real, Kairo-styled replacement for Chromium's
 * default net-error interstitial, reached via TabManager's real
 * `did-fail-load` listener (main frame only, ERR_ABORTED excluded since
 * that fires on ordinary cancelled/redirected navigations, not real
 * failures). Shows the actual error code/description Chromium reported —
 * never a generic "something went wrong."
 */
export function LoadErrorPage(): React.JSX.Element {
  const navigate = useActiveTabNavigate()
  const params = new URLSearchParams(window.location.search)
  const url = params.get('url') ?? ''
  const code = params.get('code') ?? ''
  const description = params.get('description') || 'Failed to load'

  return (
    <div className="kairo-load-error">
      <WifiOff size={32} className="kairo-load-error__icon" />
      <h1>This page didn&apos;t load</h1>
      <p className="kairo-load-error__detail">
        {description} {code && `(${code})`}
      </p>
      {url && <p className="kairo-load-error__url">{url}</p>}
      <div className="kairo-load-error__actions">
        <button className="kairo-load-error__btn" onClick={() => navigate('kairo://home')}>
          Go Home
        </button>
        <button
          className="kairo-load-error__btn kairo-load-error__btn--accent"
          onClick={() => url && navigate(url)}
          disabled={!url}
        >
          <RefreshCw size={13} /> Retry
        </button>
      </div>
    </div>
  )
}
