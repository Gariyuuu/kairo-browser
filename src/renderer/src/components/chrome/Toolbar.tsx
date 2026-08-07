import { ArrowLeft, ArrowRight, Home, RotateCw, X } from 'lucide-react'
import { useTabsStore } from '@renderer/app/useTabsStore'
import { URLBar } from './URLBar'
import './Toolbar.css'

export function Toolbar(): React.JSX.Element {
  const activeTab = useTabsStore((s) => s.activeTab)
  const goBack = useTabsStore((s) => s.goBack)
  const goForward = useTabsStore((s) => s.goForward)
  const reload = useTabsStore((s) => s.reload)
  const stop = useTabsStore((s) => s.stop)
  const navigate = useTabsStore((s) => s.navigate)
  const createTab = useTabsStore((s) => s.createTab)

  const id = activeTab?.id

  return (
    <div className="kairo-toolbar">
      <div className="kairo-toolbar__nav">
        <button
          className="kairo-toolbar__btn"
          disabled={!activeTab?.canGoBack}
          aria-label="Back"
          onClick={() => id && goBack(id)}
        >
          <ArrowLeft size={16} />
        </button>
        <button
          className="kairo-toolbar__btn"
          disabled={!activeTab?.canGoForward}
          aria-label="Forward"
          onClick={() => id && goForward(id)}
        >
          <ArrowRight size={16} />
        </button>
        <button
          className="kairo-toolbar__btn"
          aria-label={activeTab?.isLoading ? 'Stop' : 'Reload'}
          onClick={() => id && (activeTab?.isLoading ? stop(id) : reload(id))}
        >
          {activeTab?.isLoading ? <X size={16} /> : <RotateCw size={14} />}
        </button>
        <button
          className="kairo-toolbar__btn"
          aria-label="Home"
          onClick={() => id && navigate(id, 'kairo://home')}
        >
          <Home size={15} />
        </button>
      </div>

      <URLBar
        tab={activeTab}
        onNavigate={(input) => {
          if (id) navigate(id, input)
          else createTab(input)
        }}
      />
    </div>
  )
}
