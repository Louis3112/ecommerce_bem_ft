# Builds once and runs on Node, which is what `bun run start:prod` runs locally.
# Bun is only the package manager and the build tool here.
FROM oven/bun:1 AS deps
WORKDIR /app
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile

FROM deps AS build
WORKDIR /app
COPY . .
RUN bun run build
# Dev dependencies are not needed at runtime, and migrations run from the repo
# rather than from inside the container.
RUN bun install --production --frozen-lockfile

# Pinned by digest so a `24-slim` tag move cannot silently swap the base.
# Refresh with: docker buildx imagetools inspect node:24-slim --format '{{json .Manifest}}'
FROM node:24-slim@sha256:0e0ff40c39bc087845bfb27465a0df4ea419520094bc35842ff83dd8cbe6f9b6 AS runtime
WORKDIR /app
ENV NODE_ENV=production

COPY --from=build --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/dist ./dist
COPY --from=build --chown=node:node /app/package.json ./package.json
COPY --from=build --chown=node:node /app/drizzle ./drizzle
COPY --from=build --chown=node:node /app/drizzle.config.ts ./drizzle.config.ts

# The app writes uploads under /app/uploads, so the directory must belong to
# the user the process runs as, not root.
RUN mkdir -p /app/uploads && chown node:node /app /app/uploads
USER node

EXPOSE 3000

# Readiness, not liveness: it fails while the database is unreachable, which is
# what should stop traffic.
HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT??3000)+'/health/ready').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["sh", "-c", "./node_modules/.bin/drizzle-kit migrate && exec node --import ./dist/platform/logging/instrumentation.js dist/main"]
