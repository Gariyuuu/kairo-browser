/**
 * A minimal stand-in for the real `electron` module, used only so vitest
 * (running in plain Node, not inside an actual Electron process) can
 * import main-process files that reference Electron APIs at module scope
 * without those imports throwing. Only export what real test files
 * actually import — extend as needed, don't pre-build a full fake API.
 */
export const clipboard = {
  writeText: () => {}
}

export const shell = {
  openPath: async () => '',
  openExternal: async () => {},
  showItemInFolder: () => {}
}
