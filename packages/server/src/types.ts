import type { SceneGraph } from '@open-pencil/scene-graph'

export interface ServerDocumentMeta {
  id: string
  filePath: string
  name: string
  pageCount: number
  nodeCount: number
  loadedAt: number
}

export interface PageInfo {
  id: string
  name: string
}

export interface ServerDocument extends ServerDocumentMeta {
  graph: SceneGraph
  pages: PageInfo[]
}

export interface ServerDocumentSummary extends ServerDocumentMeta {
  pages: PageInfo[]
}

export interface HealthResponse {
  status: 'ok'
  version: string
  uptime: number
  documentCount: number
}

export interface ApiError {
  error: string
  details?: string
}

export interface ExportQuery {
  format: 'png' | 'jpg' | 'webp' | 'svg' | 'fig' | 'jsx'
  pageId: string
  nodeIds?: string[]
  scale?: number
  quality?: number
  trimTransparent?: boolean
}

export interface FindQuery {
  type?: string
  name?: string
  pageId?: string
  maxResults?: number
}

export interface QueryQuery {
  expression: string
  pageId?: string
}

export interface AnalyzeColorsQuery {
  pageId?: string
}

export interface AnalyzeTypographyQuery {
  pageId?: string
}

export interface AnalyzeSpacingQuery {
  pageId?: string
}

export interface AnalyzeClustersQuery {
  pageId?: string
}

export interface AnalyzeOverlapsQuery {
  pageId?: string
}

export interface ToolExecuteQuery {
  toolName: string
  args: Record<string, unknown>
  documentId?: string
  pageId?: string
}

export interface ServerOptions {
  port?: number
  host?: string
  root?: string | null
  authToken?: string | null
  corsOrigin?: string | null
  maxDocuments?: number
  webRoot?: string | null
}
