import { useEffect, useState } from 'react'
import { ShieldAlert } from 'lucide-react'
import type { ModeInfo } from '@shared/types/modes'
import { useActiveTabNavigate } from './useActiveTabNavigate'
import './internal.css'
import './BlockedPage.css'

export function BlockedPage(): React.JSX.Element {
  const navigate = useActiveTabNavigate()
  const params = new URLSearchParams(window.location.search)
  const domain = params.get('domain') ?? ''
  const targetUrl = params.get('url') ?? ''
  const modeId = params.get('modeId') ?? ''
  const [mode, setMode] = useState<ModeInfo | null>(null)

  useEffect(() => {
    if (!modeId) return
    window.kairo?.modes
      .getAll()
      .then((all) => setMode(all.find((m) => m.id === modeId) ?? null))
  }, [modeId])

  async function disableAndContinue(): Promise<void> {
    if (!modeId || !targetUrl) return
    await window.kairo?.modes.update(modeId, { distractionBlockingEnabled: false })
    navigate(targetUrl)
  }

  return (
    <div className="kairo-blocked">
      <ShieldAlert size={32} className="kairo-blocked__icon" />
      <h1>Blocked in {mode?.name ?? 'this mode'}</h1>
      <p>
        <strong>{domain}</strong> is on the distraction list for this mode. This is exactly as
        easy to turn off as it was to turn on — nothing sneaky.
      </p>
      <div className="kairo-blocked__actions">
        <button className="kairo-blocked__btn" onClick={() => navigate('kairo://home')}>
          Go Home
        </button>
        <button className="kairo-blocked__btn kairo-blocked__btn--accent" onClick={disableAndContinue}>
          Disable blocking &amp; continue
        </button>
      </div>
    </div>
  )
}
