import { useEffect, useState } from 'react'
import type { SplitState } from '@shared/types/workspaces'

export function useSplitState(): SplitState | null {
  const [split, setSplit] = useState<SplitState | null>(null)

  useEffect(() => {
    window.kairo?.tabs.getSplitState().then(setSplit)
    return window.kairo?.tabs.onSplitStateChanged(setSplit)
  }, [])

  return split
}
