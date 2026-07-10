import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'

import { BUILTIN_IO_FORMATS, IORegistry, initCanvasKit } from '@open-pencil/core/io'
import { computeAllLayouts } from '@open-pencil/core/layout'

import type { ServerDocument, ServerDocumentMeta, ServerDocumentSummary } from '#server/types'

const io = new IORegistry(BUILTIN_IO_FORMATS)

export interface DocumentStoreOptions {
  /** Root directory to resolve relative document paths against. */
  root?: string | null
  /** Maximum number of documents to keep in memory. */
  maxDocuments?: number
}

/**
 * In-memory LRU document store.
 *
 * Documents are loaded from `.fig` / `.pen` files on first access
 * and cached in an LRU map. When the cache exceeds `maxDocuments`,
 * the least-recently-used entry is evicted.
 */
export class DocumentStore {
  private readonly documents = new Map<string, ServerDocument>()
  private readonly accessOrder: string[] = []
  readonly root: string | null
  readonly maxDocuments: number

  constructor(options: DocumentStoreOptions = {}) {
    this.root = options.root ?? null
    this.maxDocuments = options.maxDocuments ?? 10
  }

  /** List all currently loaded documents (metadata only). */
  list(): ServerDocumentMeta[] {
    return Array.from(this.documents.values()).map((doc) => ({
      id: doc.id,
      filePath: doc.filePath,
      name: doc.name,
      pageCount: doc.pageCount,
      nodeCount: doc.nodeCount,
      loadedAt: doc.loadedAt
    }))
  }

  /** Get a loaded document by ID. Returns undefined if not loaded. */
  get(id: string): ServerDocument | undefined {
    const doc = this.documents.get(id)
    if (doc) {
      // Bump access order
      const idx = this.accessOrder.indexOf(id)
      if (idx !== -1) {
        this.accessOrder.splice(idx, 1)
      }
      this.accessOrder.push(id)
    }
    return doc
  }

  /** Open (load) a document from a file path. */
  async open(filePath: string): Promise<ServerDocument> {
    const resolved = this.root ? resolve(this.root, filePath) : resolve(filePath)

    // Check if already loaded
    for (const doc of this.documents.values()) {
      if (doc.filePath === resolved) return doc
    }

    const bytes = new Uint8Array(await readFile(resolved))
    const { graph } = await io.readDocument({ name: filePath, data: bytes })
    computeAllLayouts(graph)

    const id = crypto.randomUUID()
    const pages = graph.getPages()
    let nodeCount = 0
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    for (const _ of graph.getAllNodes()) { nodeCount++ }

    const doc: ServerDocument = {
      id,
      filePath: resolved,
      name: filePath.replace(/\.(fig|pen)$/i, ''),
      graph,
      pages: pages.map((p) => ({ id: p.id, name: p.name })),
      pageCount: pages.length,
      nodeCount,
      loadedAt: Date.now()
    }

    // Evict LRU if at capacity
    if (this.documents.size >= this.maxDocuments) {
      const oldest = this.accessOrder.shift()
      if (oldest) {
        this.documents.delete(oldest)
      }
    }

    this.documents.set(id, doc)
    this.accessOrder.push(id)

    return doc
  }

  /** Close (unload) a document by ID. */
  close(id: string): boolean {
    const idx = this.accessOrder.indexOf(id)
    if (idx !== -1) this.accessOrder.splice(idx, 1)
    return this.documents.delete(id)
  }

  /** Get a summary of all documents (metadata + basic info). */
  summaries(): ServerDocumentSummary[] {
    return this.list().map((meta) => ({
      ...meta,
      pages: this.documents.get(meta.id)?.pages ?? []
    }))
  }

  /** Total number of loaded documents. */
  get size(): number {
    return this.documents.size
  }

  /** Initialize CanvasKit for headless rendering (call once at server start). */
  static async initRenderer(): Promise<void> {
    await initCanvasKit()
  }
}
