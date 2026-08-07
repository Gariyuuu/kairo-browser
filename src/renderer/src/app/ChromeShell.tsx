import { useEffect } from 'react'
import { TabBar } from '@renderer/components/chrome/TabBar'
import { Toolbar } from '@renderer/components/chrome/Toolbar'
import { Sidebar } from '@renderer/components/chrome/Sidebar'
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
    <div className="kairo-app">
      <div className="kairo-app__top">
        <TabBar />
        <Toolbar />
      </div>
      <div className="kairo-app__body">
        <Sidebar />
      </div>
    </div>
  )
}
