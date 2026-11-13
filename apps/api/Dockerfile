FROM oven/bun:1.3
WORKDIR /repo
# Every workspace's package.json must be present for a frozen install of the shared lockfile.
COPY package.json bun.lock ./
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
COPY mobile/package.json mobile/
COPY packages ./packages
COPY tools ./tools
RUN bun install --frozen-lockfile --filter '@tercero/api'
COPY tsconfig.base.json ./
COPY apps/api ./apps/api
# Same step as the Vercel build; needs no DATABASE_URL.
RUN bun run --cwd apps/api build
ENV NODE_ENV=production STORAGE_LOCAL_DIR=/data/uploads
EXPOSE 8787
HEALTHCHECK --interval=30s --start-period=30s --retries=5 \
	CMD ["bun", "-e", "fetch('http://localhost:8787/public/health').then((r) => process.exit(r.ok ? 0 : 1), () => process.exit(1))"]
# Apply pending migrations, then serve.
CMD ["sh", "-c", "bun run db:bootstrap && exec bun apps/api/src/serve.ts"]
