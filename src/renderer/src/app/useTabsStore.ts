import { create } from 'zustand'
import type { TabState } from '@shared/types/tabs'

interface TabsStore {
  tabs: TabState[]
  activeTab: TabState | null
  initialized: boolean
  closedStack: string[]
  init: () => Promise<void>
  createTab: (url?: string) => Promise<void>
  closeTab: (id: string) => Promise<void>
  reopenClosedTab: () => Promise<void>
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
  closedStack: [],

  init: async () => {
    if (get().initialized || !window.kairo) return
    const tabs = await window.kairo.tabs.getAll()
    set({ tabs, activeTab: tabs.find((t) => t.isActive) ?? null, initialized: true })
    window.kairo.tabs.onStateChanged((next) => {
      set({ tabs: next, activeTab: next.find((t) => t.isActive) ?? null })
    })
  },

  createTab: async (url) => {
    await window.kairo?.tabs.create({ url, activate: true })
  },
  closeTab: async (id) => {
    const closing = get().tabs.find((t) => t.id === id)
    await window.kairo?.tabs.close(id)
    if (closing && closing.url && closing.url !== 'kairo://home') {
      set({ closedStack: [...get().closedStack, closing.url] })
    }
  },
  reopenClosedTab: async () => {
    const stack = get().closedStack
    const url = stack[stack.length - 1]
    if (!url) return
    set({ closedStack: stack.slice(0, -1) })
    await window.kairo?.tabs.create({ url, activate: true })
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
