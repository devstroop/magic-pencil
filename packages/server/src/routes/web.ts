import { existsSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'

import { serveStatic } from '@hono/node-server/serve-static'
import type { Context } from 'hono'
import type { Hono } from 'hono'

/**
 * Register static web SPA serving.
 *
 * Serves the built Vite SPA (the full OpenPencil web editor, equivalent to the
 * desktop app) from `webRoot`. Static assets are served directly; unmatched
 * non-API routes fall back to `index.html` for client-side routing.
 *
 * The web UI is public (no auth) because it is a self-contained client-side
 * editor — it renders with CanvasKit/Yoga in the browser and does not depend on
 * the REST API to function. API routes (`/api/*`, `/mcp`) remain auth-protected.
 */
export function registerWebRoutes(app: Hono, webRoot: string): boolean {
  const resolvedRoot = resolve(webRoot)
  const indexPath = join(resolvedRoot, 'index.html')

  if (!existsSync(indexPath)) {
    return false
  }

  // Serve static files (assets, wasm, fonts, icons, manifest, service worker)
  app.use(
    '/*',
    serveStatic({
      root: resolvedRoot,
      // Don't intercept API, health, or MCP routes
      onFound: (_path, c: Context) => {
        // Long-cache hashed assets; SPA shell stays revalidated
        if (c.req.path.startsWith('/assets/')) {
          c.header('Cache-Control', 'public, max-age=31536000, immutable')
        }
      },
    }),
  )

  // SPA fallback — serve index.html for client-side routes (e.g. /demo, /share/:id)
  app.get('*', async (c: Context) => {
    const html = await readFile(indexPath, 'utf8')
    return c.html(html)
  })

  return true
}
