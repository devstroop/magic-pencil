import type { Context } from 'hono'
import type { Hono } from 'hono'

import type { DocumentStore } from '#server/document-store'

export function registerHealthRoutes(app: Hono, store: DocumentStore, startTime: number, version: string) {
  app.get('/health', (c: Context) => {
    return c.json({
      status: 'ok',
      version,
      uptime: Date.now() - startTime,
      documentCount: store.size,
    })
  })
}
