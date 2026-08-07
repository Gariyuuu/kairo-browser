import { create } from 'zustand'
import type { WorkspaceInfo } from '@shared/types/workspaces'

interface WorkspacesStore {
  workspaces: WorkspaceInfo[]
  activeWorkspaceId: string | null
  initialized: boolean
  init: () => Promise<void>
  switchTo: (id: string) => Promise<void>
  create: (name: string) => Promise<void>
  rename: (id: string, name: string) => Promise<void>
  remove: (id: string) => Promise<void>
}

export const useWorkspacesStore = create<WorkspacesStore>((set, get) => ({
  workspaces: [],
  activeWorkspaceId: null,
  initialized: false,

  init: async () => {
    if (get().initialized || !window.kairo) return
    const [workspaces, activeWorkspaceId] = await Promise.all([
      window.kairo.workspaces.getAll(),
      window.kairo.workspaces.getActive()
    ])
    set({ workspaces, activeWorkspaceId, initialized: true })
    window.kairo.workspaces.onChanged((next, activeId) => {
      set({ workspaces: next, activeWorkspaceId: activeId })
    })
  },

  switchTo: async (id) => {
    await window.kairo?.workspaces.switch(id)
  },
  create: async (name) => {
    await window.kairo?.workspaces.create(name)
  },
  rename: async (id, name) => {
    await window.kairo?.workspaces.rename(id, name)
  },
  remove: async (id) => {
    await window.kairo?.workspaces.delete(id)
  }
}))
