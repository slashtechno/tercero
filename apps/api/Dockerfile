FROM oven/bun:1.3 AS base
WORKDIR /repo
COPY package.json bun.lock ./
COPY apps/api/package.json apps/api/
COPY packages ./packages
COPY tools ./tools
RUN bun install --frozen-lockfile --filter '@tercero/api' --filter '@tercero/*'
COPY apps/api ./apps/api
RUN bun run db:generate
ENV NODE_ENV=production
EXPOSE 8787
CMD ["bun", "apps/api/src/serve.ts"]
