import { ChromeShell } from './ChromeShell'
import { InternalRouter } from './InternalRouter'

export function App(): React.JSX.Element {
  const isInternalPage = window.location.protocol === 'kairo:'
  return isInternalPage ? <InternalRouter /> : <ChromeShell />
}
