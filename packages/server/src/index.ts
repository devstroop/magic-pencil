#!/usr/bin/env node
import { serve } from '@hono/node-server'
import { cors } from 'hono/cors'
import type { Context, Next } from 'hono'
import { Hono } from 'hono'

import { DocumentStore } from '#server/document-store'
import { registerAnalysisRoutes } from '#server/routes/analyze'
import { registerDocumentRoutes } from '#server/routes/documents'
import { registerExportRoutes } from '#server/routes/export'
import { registerHealthRoutes } from '#server/routes/health'
import { registerQueryRoutes } from '#server/routes/query'
import { registerToolRoutes } from '#server/routes/tools'
import { registerWebRoutes } from '#server/routes/web'
import type { ServerOptions } from '#server/types'

import packageJson from '../package.json' with { type: 'json' }

export { DocumentStore } from '#server/document-store'

const SERVER_VERSION: string = packageJson.version

function bearerToken(header: string | undefined | null): string | null {
  return header?.startsWith('Bearer ') ? header.slice('Bearer '.length) : null
}

export function createServer(options: ServerOptions = {}) {
  const authToken = options.authToken ?? null
  const corsOrigin = options.corsOrigin ?? null
  const maxDocuments = options.maxDocuments ?? 10
  const root = options.root ?? null
  const webRoot = options.webRoot ?? null
  const startTime = Date.now()

  const store = new DocumentStore({ root, maxDocuments })

  const app = new Hono()

  // Make store accessible to route handlers
  app.use('*', async (c, next) => {
    c.set('store', store)
    await next()
  })

  // CORS
  if (corsOrigin) {
    app.use('*', cors({ origin: corsOrigin, allowHeaders: ['Content-Type', 'Authorization'] }))
  }

  // Auth middleware — scoped to API and MCP routes only.
  // The web UI (static SPA) stays public; it is a self-contained client-side
  // editor and does not require the API to function.
  if (authToken) {
    const requireAuth = async (c: Context, next: Next) => {
      const provided = bearerToken(c.req.header('Authorization'))
      if (!provided || provided !== authToken) {
        return c.json({ error: 'Unauthorized' }, 401)
      }
      return next()
    }
    app.use('/api/*', requireAuth)
    app.use('/mcp', requireAuth)
  }

  // Error handling
  app.onError((err: Error, c) => {
    console.error(`[${new Date().toISOString()}] ${err.message}`)
    return c.json({ error: err.message || 'Internal server error' }, 500)
  })

  // Register API route groups
  registerHealthRoutes(app, store, startTime, SERVER_VERSION)
  registerDocumentRoutes(app)
  registerQueryRoutes(app)
  registerExportRoutes(app)
  registerAnalysisRoutes(app)
  registerToolRoutes(app, store)

  // Register web SPA serving last, so API routes take priority.
  // The web UI is a self-contained client-side editor (CanvasKit + Yoga in-browser)
  // and does not require the REST API to function.
  let webServed = false
  if (webRoot) {
    webServed = registerWebRoutes(app, webRoot)
  }

  return { app, store, startTime, webServed }
}

// ── CLI entry ──

if (
  import.meta.url === `file://${process.argv[1]}` ||
  process.argv[1]?.endsWith('index.mjs')
) {
  if (process.argv.includes('--help') || process.argv.includes('-h')) {
    process.stdout.write(
      `openpencil-server\n\nStart the OpenPencil standalone server.\n\n` +
        `Environment variables:\n` +
        `  PORT                     HTTP port (default: 7600)\n` +
        `  HOST                     Host to bind to (default: 127.0.0.1)\n` +
        `  OPENPENCIL_SERVER_ROOT   Document root directory\n` +
        `  OPENPENCIL_WEB_ROOT      Web SPA build directory (serves editor at /)\n` +
        `  OPENPENCIL_AUTH_TOKEN    Bearer token for API auth\n` +
        `  OPENPENCIL_CORS_ORIGIN   CORS origin (default: none)\n` +
        `  OPENPENCIL_MAX_DOCUMENTS Max cached documents (default: 10)\n`,
    )
    process.exit(0)
  }

  const port = Number.parseInt(process.env.PORT ?? '7600', 10)
  const host = process.env.HOST ?? '127.0.0.1'
  const root = process.env.OPENPENCIL_SERVER_ROOT?.trim() || null
  const webRoot = process.env.OPENPENCIL_WEB_ROOT?.trim() || null
  const authToken = process.env.OPENPENCIL_AUTH_TOKEN?.trim() || null
  const corsOrigin = process.env.OPENPENCIL_CORS_ORIGIN?.trim() || null
  const maxDocuments = Number.parseInt(process.env.OPENPENCIL_MAX_DOCUMENTS ?? '10', 10)

  // Initialize CanvasKit for headless rendering
  console.error('Initializing CanvasKit for headless rendering...')
  DocumentStore.initRenderer()
    .then(() => console.error('CanvasKit initialized.'))
    .catch((e: Error) =>
      console.error('Warning: CanvasKit init failed. Raster export unavailable:', e.message),
    )

  const { app, webServed } = createServer({ port, host, root, webRoot, authToken, corsOrigin, maxDocuments })

  serve({ fetch: app.fetch, port, hostname: host })

  console.error(`OpenPencil Server v${SERVER_VERSION}`)
  console.error(`  HTTP:  http://${host}:${port}`)
  if (webServed) console.error(`  Web:   http://${host}:${port}/  (editor UI)`)
  console.error(`  MCP:   http://${host}:${port}/mcp`)
  console.error(`  Health: http://${host}:${port}/health`)
  if (root) console.error(`  Docs:  ${root}`)
  if (webRoot && !webServed) console.error(`  Web:   (not found at ${webRoot} — API-only mode)`)
  if (authToken) console.error(`  Auth:  Bearer token required for /api and /mcp`)
}
