# ── Builder stage ──
FROM oven/bun:1.3 AS builder
WORKDIR /app

# Install all workspace dependencies
COPY package.json bun.lock tsconfig.json tsconfig.node.json ./
COPY packages/ packages/
RUN bun install --frozen-lockfile

# Build workspace dependency chain
RUN bun --filter @open-pencil/scene-graph build && \
    bun --filter @open-pencil/pen build && \
    bun --filter @open-pencil/kiwi build && \
    bun --filter @open-pencil/fig build && \
    bun --filter @open-pencil/core build && \
    bun --filter @open-pencil/dom-css build && \
    bun --filter @open-pencil/server build

# ── Runtime stage ──
FROM oven/bun:1.3-slim
WORKDIR /app

# Install system deps for CanvasKit + healthcheck
RUN apt-get update && apt-get install -y --no-install-recommends \
    ca-certificates \
    curl \
    && rm -rf /var/lib/apt/lists/*

# Copy entire workspace so workspace:* package resolution works at runtime
COPY --from=builder /app/packages ./packages
COPY --from=builder /app/node_modules ./node_modules

# Copy the pre-built web SPA (built on host with `bunx vite build`)
COPY dist/ ./web

# Create document volume
VOLUME /data

ENV PORT=7600
ENV HOST=0.0.0.0
ENV OPENPENCIL_SERVER_ROOT=/data/documents
ENV OPENPENCIL_WEB_ROOT=/app/web

EXPOSE 7600

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD curl -f http://localhost:7600/health || exit 1

CMD ["bun", "packages/server/dist/index.mjs"]
