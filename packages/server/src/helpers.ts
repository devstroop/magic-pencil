import type { Context } from 'hono'
import { HTTPException } from 'hono/http-exception'

import type { DocumentStore } from '#server/document-store'
import type { ServerDocument } from '#server/types'

/**
 * Extend Hono's context variables to include the store.
 */
declare module 'hono' {
  interface ContextVariableMap {
    store: DocumentStore
  }
}

/**
 * Get a loaded document from the store, throwing 404 if not found.
 */
export function getDoc(store: DocumentStore, id: string): ServerDocument {
  const doc = store.get(id)
  if (!doc) throw new HTTPException(404, { message: 'Document not found' })
  return doc
}

/**
 * Resolve a page ID or fall back to the first page.
 */
export function resolvePageId(doc: ServerDocument, pageId?: string): string {
  if (pageId) return pageId
  return doc.pages[0]?.id ?? doc.graph.rootId
}

/**
 * Resolve node IDs for export: use provided nodeIds, or all children of a page.
 */
export function resolveNodeIds(doc: ServerDocument, pageId: string, nodeIds?: string[]): string[] {
  if (nodeIds && nodeIds.length > 0) return nodeIds
  const page = doc.graph.getNode(pageId)
  return page?.childIds ?? []
}

/**
 * Resolve the document store instance from Hono context.
 */
export function getStore(c: Context): DocumentStore {
  const store = c.get('store')
  if (!store) throw new HTTPException(500, { message: 'Document store not available' })
  return store
}
