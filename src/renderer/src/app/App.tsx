import { ChromeShell } from './ChromeShell'
import { InternalRouter } from './InternalRouter'
import { useThemeSync } from './useThemeSync'
import { ThemeBackgroundLayer } from './ThemeBackgroundLayer'

export function App(): React.JSX.Element {
  useThemeSync()
  const isInternalPage = window.location.protocol === 'kairo:'
  return (
    <>
      {!isInternalPage && <ThemeBackgroundLayer />}
      {isInternalPage ? <InternalRouter /> : <ChromeShell />}
    </>
  )
}
