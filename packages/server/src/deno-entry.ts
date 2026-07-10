// Deno entrypoint for OpenPencil Server
// Run with: deno run -A packages/server/src/deno-entry.ts

// @ts-types="npm:@hono/node-server"
import { Hono } from 'npm:hono'

// Import the server factory
import { createServer } from './index.ts'

// Deno-compatible serve implementation
// Instead of @hono/node-server, use Deno.serve directly

const port = Number.parseInt(Deno.env.get('PORT') ?? '7600', 10)
const host = Deno.env.get('HOST') ?? '127.0.0.1'
const root = Deno.env.get('OPENPENCIL_SERVER_ROOT')?.trim() || null
const authToken = Deno.env.get('OPENPENCIL_AUTH_TOKEN')?.trim() || null
const corsOrigin = Deno.env.get('OPENPENCIL_CORS_ORIGIN')?.trim() || null
const maxDocuments = Number.parseInt(Deno.env.get('OPENPENCIL_MAX_DOCUMENTS') ?? '10', 10)

const { app } = createServer({ port, host, root, authToken, corsOrigin, maxDocuments })

console.error(`OpenPencil Server (Deno)`)
console.error(`  HTTP:  http://${host}:${port}`)
console.error(`  MCP:   http://${host}:${port}/mcp`)
console.error(`  Health: http://${host}:${port}/health`)

// Deno.serve uses the standard Request/Response pattern that Hono supports natively
Deno.serve({ port, hostname: host }, app.fetch)
