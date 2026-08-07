export interface WorkspaceInfo {
  id: string
  name: string
  color: string
  position: number
}

export interface SplitState {
  primaryTabId: string
  secondaryTabId: string
  ratio: number
}
