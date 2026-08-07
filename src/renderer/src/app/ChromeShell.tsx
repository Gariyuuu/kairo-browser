import { useEffect } from 'react'
import { TabBar } from '@renderer/components/chrome/TabBar'
import { Toolbar } from '@renderer/components/chrome/Toolbar'
import { useTabsStore } from './useTabsStore'
import { useKeyboardShortcuts } from './useKeyboardShortcuts'
import './ChromeShell.css'

export function ChromeShell(): React.JSX.Element {
  const init = useTabsStore((s) => s.init)
  useKeyboardShortcuts()

  useEffect(() => {
    void init()
  }, [init])

  return (
    <div className="kairo-shell">
      <TabBar />
      <Toolbar />
    </div>
  )
}
