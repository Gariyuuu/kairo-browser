import { net, protocol } from 'electron'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { is } from '@electron-toolkit/utils'

export const INTERNAL_SCHEME = 'kairo'

/** Must run before app.whenReady(). */
export function registerInternalSchemePrivileges(): void {
  protocol.registerSchemesAsPrivileged([
    {
      scheme: INTERNAL_SCHEME,
      privileges: {
        standard: true,
        secure: true,
        supportFetchAPI: true,
        corsEnabled: true,
        stream: true
      }
    }
  ])
}

/** Serves the renderer bundle under kairo://<page> — e.g. kairo://home, kairo://history. */
export function registerInternalSchemeHandler(): void {
  protocol.handle(INTERNAL_SCHEME, async (request) => {
    const url = new URL(request.url)
    const pathname = url.pathname === '' || url.pathname === '/' ? '/index.html' : url.pathname

    if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
      const target = new URL(pathname + url.search, process.env['ELECTRON_RENDERER_URL'])
      return net.fetch(target.toString())
    }

    const filePath = join(__dirname, '../renderer', pathname)
    return net.fetch(pathToFileURL(filePath).toString())
  })
}
