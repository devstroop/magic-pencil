# @open-pencil/server

**Standalone HTTP server** for OpenPencil — serves the full web editor UI (equivalent to desktop) plus a REST API for document management, query, analysis, export, and tool execution. Can run standalone, in Docker, or experimentally on Deno.

## Quick start

```bash
# Install globally
npm install -g @open-pencil/server

# Start the server
openpencil-server

# With custom root directory
OPENPENCIL_SERVER_ROOT=./design-files openpencil-server

# Serve the web editor UI at / (point at a built Vite dist)
OPENPENCIL_WEB_ROOT=./dist openpencil-server
```

## Web UI

When `OPENPENCIL_WEB_ROOT` points at a built web SPA (`bunx vite build` → `dist/`), the full OpenPencil editor is served at `/` — the same client-side editor as the desktop app (CanvasKit + Yoga run in-browser). The web UI is public; API routes (`/api/*`, `/mcp`) stay behind the auth token.

## Development

```bash
# From the monorepo root
bun run build:packages

# Build the web UI
bunx vite build

# Start the server (web + API)
PORT=7600 OPENPENCIL_SERVER_ROOT=./tests/fixtures OPENPENCIL_WEB_ROOT=./dist bun packages/server/dist/index.mjs
```

## API Endpoints

### Health

```
GET /health
```

### Documents

```
GET  /api/documents           # List loaded documents
POST /api/documents/open      # Open a document (body: { "path": "..." })
GET  /api/documents/:id       # Get document metadata
DELETE /api/documents/:id     # Close/unload a document
```

### Query / Read

```
GET  /api/documents/:id/pages      # List pages
GET  /api/documents/:id/tree       # Full node tree
GET  /api/documents/:id/info       # Document summary
GET  /api/documents/:id/nodes/:nodeId  # Single node details
POST /api/documents/:id/find       # Search nodes by name/type
POST /api/documents/:id/query      # XPath query
```

### Export

```
POST /api/documents/:id/export
```

Body: `{ "format": "png"|"jpg"|"webp"|"svg"|"fig"|"jsx", "pageId": "...", "nodeIds": [...], "scale": 2 }`

### Analysis

```
POST /api/documents/:id/analyze/colors
POST /api/documents/:id/analyze/typography
POST /api/documents/:id/analyze/spacing
POST /api/documents/:id/analyze/clusters
POST /api/documents/:id/analyze/overlaps
```

### Tools

```
GET  /api/documents/:id/tools              # List available tools
POST /api/documents/:id/tools/:toolName    # Execute a tool
```

### MCP

```
POST /mcp    # MCP Streamable HTTP transport
```

## Environment Variables

| Variable | Default | Description |
|---|---|---|
| `PORT` | `7600` | HTTP server port |
| `HOST` | `127.0.0.1` | Host to bind to |
| `OPENPENCIL_SERVER_ROOT` | — | Root directory for document paths |
| `OPENPENCIL_AUTH_TOKEN` | — | Bearer token for API authentication |
| `OPENPENCIL_CORS_ORIGIN` | — | CORS origin header |
| `OPENPENCIL_MAX_DOCUMENTS` | `10` | Maximum cached documents |

## Docker

```bash
# Build and run
docker compose up

# With auth
OPENPENCIL_AUTH_TOKEN=my-secret docker compose up
```

## Deno

```bash
deno run -A packages/server/src/deno-entry.ts
```
