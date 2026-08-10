import { create } from 'zustand'
import type { TabState } from '@shared/types/tabs'
import { playTabClose, playTabOpen } from './sounds'

interface TabsStore {
  tabs: TabState[]
  activeTab: TabState | null
  initialized: boolean
  init: () => Promise<void>
  createTab: (url?: string) => Promise<void>
  closeTab: (id: string) => Promise<void>
  activateTab: (id: string) => Promise<void>
  navigate: (id: string, url: string) => Promise<void>
  goBack: (id: string) => Promise<void>
  goForward: (id: string) => Promise<void>
  reload: (id: string) => Promise<void>
  stop: (id: string) => Promise<void>
}

export const useTabsStore = create<TabsStore>((set, get) => ({
  tabs: [],
  activeTab: null,
  initialized: false,

  init: async () => {
    if (get().initialized || !window.kairo) return
    const tabs = await window.kairo.tabs.getAll()
    set({ tabs, activeTab: tabs.find((t) => t.isActive) ?? null, initialized: true })
    // Diffing the real tab count here (rather than only calling the sound
    // from createTab/closeTab below) catches every path that changes it —
    // the sidebar/tab-bar buttons, the native Cmd+T/Cmd+W menu
    // accelerators (which bypass this store entirely), context menus, and
    // session restore — with one hook instead of duplicating it at each
    // call site.
    window.kairo.tabs.onStateChanged((next) => {
      const prevCount = get().tabs.length
      // Only a real single open/close plays a sound — a bulk change (session
      // restore adding several tabs at once, "Close Others") would otherwise
      // fire a machine-gun of blips instead of one clean sound.
      const delta = next.length - prevCount
      if (delta === 1) playTabOpen()
      else if (delta === -1) playTabClose()
      set({ tabs: next, activeTab: next.find((t) => t.isActive) ?? null })
    })
  },

  createTab: async (url) => {
    await window.kairo?.tabs.create({ url, activate: true })
  },
  closeTab: async (id) => {
    await window.kairo?.tabs.close(id)
  },
  activateTab: async (id) => {
    await window.kairo?.tabs.activate(id)
  },
  navigate: async (id, url) => {
    await window.kairo?.tabs.navigate(id, url)
  },
  goBack: async (id) => {
    await window.kairo?.tabs.goBack(id)
  },
  goForward: async (id) => {
    await window.kairo?.tabs.goForward(id)
  },
  reload: async (id) => {
    await window.kairo?.tabs.reload(id)
  },
  stop: async (id) => {
    await window.kairo?.tabs.stop(id)
  }
}))
