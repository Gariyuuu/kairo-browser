import { useEffect } from 'react'
import { TabBar } from '@renderer/components/chrome/TabBar'
import { Toolbar } from '@renderer/components/chrome/Toolbar'
import { Sidebar } from '@renderer/components/chrome/Sidebar'
import { TabUniverse } from '@renderer/components/chrome/TabUniverse'
import { AISidebar } from '@renderer/components/chrome/AISidebar'
import { SplitDivider } from '@renderer/components/chrome/SplitDivider'
import { useTabsStore } from './useTabsStore'
import { useKeyboardShortcuts } from './useKeyboardShortcuts'
import { useLayoutSync } from './useLayoutSync'
import { OnboardingTour } from './OnboardingTour'
import './ChromeShell.css'

export function ChromeShell(): React.JSX.Element {
  const init = useTabsStore((s) => s.init)
  const layout = useLayoutSync()
  useKeyboardShortcuts()

  useEffect(() => {
    void init()
  }, [init])

  return (
    <div className="kairo-app">
      <div className="kairo-app__top">
        {layout === 'horizontal' && <TabBar />}
        <Toolbar />
      </div>
      <div className="kairo-app__body">
        <Sidebar layout={layout} />
        <div className="kairo-app__content">
          <SplitDivider />
        </div>
      </div>
      <TabUniverse />
      <AISidebar />
      <OnboardingTour />
    </div>
  )
}
