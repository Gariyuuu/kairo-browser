import { useCallback } from 'react'

/**
 * Internal pages (New Tab, History, Bookmarks...) render inside a tab's own
 * WebContentsView, not the chrome shell, so they don't have a Zustand tab
 * store to reach into. Only the active tab is ever visible/interactive, so
 * "the active tab" from getAll() is always this page's own tab.
 */
export function useActiveTabNavigate(): (url: string) => Promise<void> {
  return useCallback(async (url: string) => {
    if (!window.kairo) return
    const tabs = await window.kairo.tabs.getAll()
    const activeId = tabs.find((t) => t.isActive)?.id
    if (activeId) await window.kairo.tabs.navigate(activeId, url)
  }, [])
}
