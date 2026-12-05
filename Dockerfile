# ─── Build: instala dependências, gera o Prisma Client e compila API e frontend ───
FROM node:22-bookworm-slim AS build
RUN apt-get update && apt-get install -y --no-install-recommends openssl && rm -rf /var/lib/apt/lists/* \
  && corepack enable && corepack prepare pnpm@10.13.1 --activate
WORKDIR /app
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.base.json ./
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
RUN pnpm install --frozen-lockfile
COPY prisma prisma
COPY apps apps
RUN pnpm --filter @impulso/api prisma:generate \
  && pnpm --filter @impulso/api build \
  && pnpm --filter @impulso/web build \
  # Pasta final só com as dependências de produção da API (inclui o CLI do Prisma para as migrações).
  && pnpm --filter @impulso/api deploy --prod --legacy /out \
  && rm -rf /out/src /out/test /out/dist /out/*.config.ts /out/tsconfig.json \
  && cp -r apps/api/dist /out/dist \
  && cp -r prisma /out/prisma \
  && cp -r apps/web/dist /out/web \
  && cd /out && node node_modules/prisma/build/index.js generate --schema prisma/schema.prisma

# ─── Runtime: API Fastify servindo também o frontend compilado (SPA) ───
FROM node:22-bookworm-slim AS runtime
RUN apt-get update && apt-get install -y --no-install-recommends openssl && rm -rf /var/lib/apt/lists/* \
  && useradd -r -u 1001 impulso
WORKDIR /app
ENV NODE_ENV=production \
    PORT=8080 \
    SERVE_WEB_DIST=/app/web
COPY --from=build --chown=impulso /out /app
COPY --chmod=755 scripts/docker-entrypoint.sh /usr/local/bin/docker-entrypoint.sh
USER impulso
EXPOSE 8080
HEALTHCHECK --interval=15s --timeout=5s --start-period=30s CMD node -e "fetch('http://localhost:8080/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
ENTRYPOINT ["docker-entrypoint.sh"]
