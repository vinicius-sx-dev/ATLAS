ARG ATLAS_NODE_IMAGE=node:24.24.0-bookworm-slim
FROM ${ATLAS_NODE_IMAGE}
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends poppler-utils ca-certificates \
    && rm -rf /var/lib/apt/lists/* \
    && npm install --global pnpm@11.25.0
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml .node-version tsconfig.json ./
COPY apps/api/package.json apps/api/
COPY apps/worker/package.json apps/worker/
COPY packages/db/package.json packages/db/
COPY packages/domain/package.json packages/domain/
RUN pnpm install --frozen-lockfile --prod
COPY apps/api apps/api
COPY apps/worker apps/worker
COPY packages/db packages/db
COPY packages/domain packages/domain
COPY docs/diagramas/manifesto.json docs/diagramas/
USER node
EXPOSE 3000
CMD ["node","apps/api/main.ts"]
