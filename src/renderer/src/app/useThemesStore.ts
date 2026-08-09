import { create } from 'zustand'
import type { ThemeInfo, ThemeUpdatePatch } from '@shared/types/themes'

interface ThemesStore {
  themes: ThemeInfo[]
  initialized: boolean
  init: () => Promise<void>
  activate: (id: string | null) => Promise<void>
  create: (name: string) => Promise<ThemeInfo | undefined>
  update: (id: string, patch: ThemeUpdatePatch) => Promise<void>
  remove: (id: string) => Promise<void>
}

export const useThemesStore = create<ThemesStore>((set, get) => ({
  themes: [],
  initialized: false,

  init: async () => {
    if (get().initialized || !window.kairo) return
    const themes = await window.kairo.themes.getAll()
    set({ themes, initialized: true })
    window.kairo.themes.onChanged(() => {
      window.kairo?.themes.getAll().then((next) => set({ themes: next }))
    })
  },

  activate: async (id) => {
    await window.kairo?.themes.activate(id)
  },
  create: async (name) => window.kairo?.themes.create(name),
  update: async (id, patch) => {
    await window.kairo?.themes.update(id, patch)
  },
  remove: async (id) => {
    await window.kairo?.themes.delete(id)
  }
}))
