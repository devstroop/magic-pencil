import type { Context } from 'hono'
import type { Hono } from 'hono'
import { HTTPException } from 'hono/http-exception'

import { getDoc, getStore, resolveNodeIds } from '#server/helpers'
import type { ExportQuery } from '#server/types'

export function registerExportRoutes(app: Hono) {
  // POST /api/documents/:id/export — export to various formats
  app.post('/api/documents/:id/export', async (c: Context) => {
    const store = getStore(c)
    const doc = getDoc(store, c.req.param('id'))
    const body = (await c.req.json()) as ExportQuery
    const { format, pageId, nodeIds, scale, quality, trimTransparent } = body

    if (!format) throw new HTTPException(400, { message: '`format` is required' })
    if (!pageId) throw new HTTPException(400, { message: '`pageId` is required' })

    const targetNodeIds = resolveNodeIds(doc, pageId, nodeIds)

    switch (format) {
      case 'png':
      case 'jpg':
      case 'webp': {
        const { headlessRenderNodes } = await import('@open-pencil/core/io')
        const result = await headlessRenderNodes(doc.graph, pageId, targetNodeIds, {
          scale: scale ?? 2,
          format,
          quality: quality ?? 92,
          trimTransparent: trimTransparent ?? false,
        })
        if (!result) throw new HTTPException(500, { message: 'Rendering failed' })
        const mime = format === 'png' ? 'image/png' : format === 'jpg' ? 'image/jpeg' : 'image/webp'
        return new Response(result, {
          headers: {
            'Content-Type': mime,
            'Content-Length': String(result.byteLength),
          },
        })
      }

      case 'svg': {
        const { renderNodesToSVG } = await import('@open-pencil/core/io')
        const svgText = renderNodesToSVG(doc.graph, pageId, targetNodeIds)
        if (!svgText) throw new HTTPException(500, { message: 'SVG rendering failed' })
        return new Response(svgText, { headers: { 'Content-Type': 'image/svg+xml' } })
      }

      case 'fig': {
        const { exportFigFile } = await import('@open-pencil/core/io')
        const bytes = await exportFigFile(doc.graph)
        return new Response(bytes, {
          headers: {
            'Content-Type': 'application/x-figma',
            'Content-Disposition': `attachment; filename="${doc.name}.fig"`,
          },
        })
      }

      case 'jsx': {
        const { selectionToJSX } = await import('@open-pencil/core/io')
        const jsx = selectionToJSX(targetNodeIds, doc.graph)
        return c.json({ jsx })
      }

      default:
        throw new HTTPException(400, { message: `Unsupported format: ${format}` })
    }
  })
}
