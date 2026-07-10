import type { Context } from 'hono'
import type { Hono } from 'hono'
import { HTTPException } from 'hono/http-exception'

import { executeRpcCommand } from '@open-pencil/core/rpc'

import { getDoc, getStore } from '#server/helpers'

export function registerQueryRoutes(app: Hono) {
  // GET /api/documents/:id/pages — list pages
  app.get('/api/documents/:id/pages', (c: Context) => {
    const store = getStore(c)
    const doc = getDoc(store, c.req.param('id'))
    return c.json(executeRpcCommand(doc.graph, 'pages', {}))
  })

  // GET /api/documents/:id/tree — full node tree
  app.get('/api/documents/:id/tree', (c: Context) => {
    const store = getStore(c)
    const doc = getDoc(store, c.req.param('id'))
    return c.json(executeRpcCommand(doc.graph, 'tree', {}))
  })

  // GET /api/documents/:id/info — document summary info
  app.get('/api/documents/:id/info', (c: Context) => {
    const store = getStore(c)
    const doc = getDoc(store, c.req.param('id'))
    return c.json(executeRpcCommand(doc.graph, 'info', {}))
  })

  // GET /api/documents/:id/nodes/:nodeId — single node details
  app.get('/api/documents/:id/nodes/:nodeId', (c: Context) => {
    const store = getStore(c)
    const doc = getDoc(store, c.req.param('id'))
    return c.json(executeRpcCommand(doc.graph, 'node', { id: c.req.param('nodeId') }))
  })

  // POST /api/documents/:id/find — search nodes
  app.post('/api/documents/:id/find', async (c: Context) => {
    const store = getStore(c)
    const doc = getDoc(store, c.req.param('id'))
    const body = await c.req.json().catch(() => ({}))
    return c.json(executeRpcCommand(doc.graph, 'find', body))
  })

  // POST /api/documents/:id/query — XPath query
  app.post('/api/documents/:id/query', async (c: Context) => {
    const store = getStore(c)
    const doc = getDoc(store, c.req.param('id'))
    const body = (await c.req.json()) as { selector: string }
    if (!body.selector) throw new HTTPException(400, { message: '`selector` is required' })
    return c.json(executeRpcCommand(doc.graph, 'query', { selector: body.selector }))
  })
}
