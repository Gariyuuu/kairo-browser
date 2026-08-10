import { create } from 'zustand'
import type { ModeInfo, ModeUpdatePatch } from '@shared/types/modes'
import { playModeSwitch } from './sounds'

interface ModesStore {
  modes: ModeInfo[]
  initialized: boolean
  init: () => Promise<void>
  activate: (id: string) => Promise<void>
  create: (name: string) => Promise<ModeInfo | undefined>
  update: (id: string, patch: ModeUpdatePatch) => Promise<void>
  remove: (id: string) => Promise<void>
}

export const useModesStore = create<ModesStore>((set, get) => ({
  modes: [],
  initialized: false,

  init: async () => {
    if (get().initialized || !window.kairo) return
    const modes = await window.kairo.modes.getAll()
    set({ modes, initialized: true })
    window.kairo.modes.onChanged(() => {
      window.kairo?.modes.getAll().then((next) => set({ modes: next }))
    })
  },

  activate: async (id) => {
    playModeSwitch()
    await window.kairo?.modes.activate(id)
  },
  create: async (name) => {
    return window.kairo?.modes.create(name)
  },
  update: async (id, patch) => {
    await window.kairo?.modes.update(id, patch)
  },
  remove: async (id) => {
    await window.kairo?.modes.delete(id)
  }
}))

/** A mode is "active" iff its bound workspace is the current workspace —
 * derived, never stored separately, so it can't desync from reality. */
export function useActiveMode(activeWorkspaceId: string | null): ModeInfo | null {
  const modes = useModesStore((s) => s.modes)
  if (!activeWorkspaceId) return null
  return modes.find((m) => m.workspaceId === activeWorkspaceId) ?? null
}
