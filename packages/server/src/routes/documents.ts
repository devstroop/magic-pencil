import type { Context } from 'hono'
import type { Hono } from 'hono'
import { HTTPException } from 'hono/http-exception'

import { getDoc, getStore } from '#server/helpers'

export function registerDocumentRoutes(app: Hono) {
  // GET /api/documents �� list all loaded documents
  app.get('/api/documents', (c: Context) => {
    const store = getStore(c)
    return c.json(store.summaries())
  })

  // POST /api/documents/open — open/load a document
  app.post('/api/documents/open', async (c: Context) => {
    const store = getStore(c)
    const { path: filePath } = (await c.req.json()) as { path: string }
    if (!filePath) {
      throw new HTTPException(400, { message: '`path` is required' })
    }
    try {
      const doc = await store.open(filePath)
      return c.json({
        id: doc.id,
        name: doc.name,
        filePath: doc.filePath,
        pageCount: doc.pageCount,
        nodeCount: doc.nodeCount,
        loadedAt: doc.loadedAt,
        pages: doc.pages,
      }, 201)
    } catch (e) {
      throw new HTTPException(400, {
        message: `Failed to open document: ${e instanceof Error ? e.message : String(e)}`,
      })
    }
  })

  // GET /api/documents/:id — get document metadata
  app.get('/api/documents/:id', (c: Context) => {
    const store = getStore(c)
    const doc = getDoc(store, c.req.param('id'))
    return c.json({
      id: doc.id,
      name: doc.name,
      filePath: doc.filePath,
      pageCount: doc.pageCount,
      nodeCount: doc.nodeCount,
      loadedAt: doc.loadedAt,
      pages: doc.pages,
    })
  })

  // DELETE /api/documents/:id — close/unload a document
  app.delete('/api/documents/:id', (c: Context) => {
    const store = getStore(c)
    const closed = store.close(c.req.param('id'))
    if (!closed) throw new HTTPException(404, { message: 'Document not found' })
    return c.json({ status: 'closed' })
  })
}
