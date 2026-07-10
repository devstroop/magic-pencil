import type { Context } from 'hono'
import type { Hono } from 'hono'

import { executeRpcCommand } from '@open-pencil/core/rpc'

import { getDoc, getStore } from '#server/helpers'

export function registerAnalysisRoutes(app: Hono) {
  const ANALYZE_COMMANDS = [
    'analyze_colors',
    'analyze_typography',
    'analyze_spacing',
    'analyze_clusters',
    'analyze_overlaps',
  ] as const

  for (const cmd of ANALYZE_COMMANDS) {
    const path = `/api/documents/:id/analyze/${cmd.replace('analyze_', '')}`
    app.post(path, async (c: Context) => {
      const store = getStore(c)
      const doc = getDoc(store, c.req.param('id'))
      const body = await c.req.json().catch(() => ({}))
      return c.json(executeRpcCommand(doc.graph, cmd, { pageId: (body as { pageId?: string }).pageId }))
    })
  }
}
