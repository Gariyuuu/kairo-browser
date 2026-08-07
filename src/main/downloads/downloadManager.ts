import { BrowserWindow, shell, type Session } from 'electron'
import { randomUUID } from 'node:crypto'
import { IpcChannel } from '@shared/constants/ipc'
import type { DownloadEntry } from '@shared/types/storage'
import { getAllDownloads, upsertDownload } from '@main/storage/downloads'

export function registerDownloadHandling(session: Session, win: BrowserWindow): void {
  session.on('will-download', (_event, item) => {
    const id = randomUUID()
    const entry: DownloadEntry = {
      id,
      filename: item.getFilename(),
      path: item.getSavePath() || item.getFilename(),
      url: item.getURL(),
      sourceUrl: item.getURL(),
      status: 'progressing',
      receivedBytes: 0,
      totalBytes: item.getTotalBytes(),
      startedAt: Date.now(),
      completedAt: null
    }
    upsertDownload(entry)
    broadcast(win)

    item.on('updated', (_e, state) => {
      entry.receivedBytes = item.getReceivedBytes()
      entry.totalBytes = item.getTotalBytes()
      entry.status = state === 'interrupted' ? 'interrupted' : 'progressing'
      entry.path = item.getSavePath()
      upsertDownload(entry)
      broadcast(win)
    })

    item.once('done', (_e, state) => {
      entry.status = state === 'completed' ? 'completed' : state === 'cancelled' ? 'cancelled' : 'interrupted'
      entry.completedAt = Date.now()
      entry.path = item.getSavePath()
      upsertDownload(entry)
      broadcast(win)
    })
  })
}

function broadcast(win: BrowserWindow): void {
  if (win.isDestroyed()) return
  win.webContents.send(IpcChannel.DownloadsStateChanged, getAllDownloads())
}

export function openDownload(path: string): void {
  void shell.openPath(path)
}

export function showDownloadInFolder(path: string): void {
  shell.showItemInFolder(path)
}
