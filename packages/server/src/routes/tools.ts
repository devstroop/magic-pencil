import type { Context } from 'hono'
import type { Hono } from 'hono'
import { HTTPException } from 'hono/http-exception'

import { ALL_TOOLS } from '@open-pencil/core/tools'
import { FigmaAPI } from '@open-pencil/core/figma-api'

import type { DocumentStore } from '#server/document-store'

export function registerToolRoutes(app: Hono, store: DocumentStore) {
  // POST /api/documents/:id/tools/:toolName — execute a single tool
  app.post('/api/documents/:id/tools/:toolName', async (c: Context) => {
    const docId = c.req.param('id')
    const toolName = c.req.param('toolName')
    const doc = store.get(docId)
    if (!doc) throw new HTTPException(404, { message: 'Document not found' })
    const def = ALL_TOOLS.find((t) => t.name === toolName)
    if (!def) throw new HTTPException(404, { message: `Unknown tool: ${toolName}` })
    const body = (await c.req.json()) as Record<string, unknown>
    const pageId = body.page_id as string | undefined
    try {
      const api = new FigmaAPI(doc.graph)
      if (pageId) {
        const page = api.wrapNode(pageId)
        api.currentPage = page
      }
      const rawResult = await def.execute(api, body)
      return c.json(rawResult)
    } catch (e) {
      throw new HTTPException(500, {
        message: `Tool execution failed: ${e instanceof Error ? e.message : String(e)}`,
      })
    }
  })

  // GET /api/documents/:id/tools — list available tools
  app.get('/api/documents/:id/tools', (c: Context) => {
    return c.json(
      ALL_TOOLS.map((t) => ({ name: t.name, description: t.description, params: t.params })),
    )
  })
}
