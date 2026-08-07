import { ChromeShell } from './ChromeShell'
import { InternalRouter } from './InternalRouter'
import { useThemeSync } from './useThemeSync'

export function App(): React.JSX.Element {
  useThemeSync()
  const isInternalPage = window.location.protocol === 'kairo:'
  return isInternalPage ? <InternalRouter /> : <ChromeShell />
}
