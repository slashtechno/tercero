FROM oven/bun:1.3 AS build
WORKDIR /repo
# PUBLIC_* values are inlined into the bundle at build time ($env/static/public needs every one to exist).
ARG PUBLIC_API_BASE_URL
ARG PUBLIC_WEB_ORIGIN
ARG PUBLIC_AUTH_PROVIDER=clerk
ARG PUBLIC_CLERK_PUBLISHABLE_KEY=""
ARG PUBLIC_MAP_TILE_URL=""
ARG PUBLIC_MAP_ATTRIBUTION=""
ARG PUBLIC_GEOCODER_URL=""
ENV PUBLIC_API_BASE_URL=$PUBLIC_API_BASE_URL PUBLIC_WEB_ORIGIN=$PUBLIC_WEB_ORIGIN \
	PUBLIC_AUTH_PROVIDER=$PUBLIC_AUTH_PROVIDER PUBLIC_CLERK_PUBLISHABLE_KEY=$PUBLIC_CLERK_PUBLISHABLE_KEY \
	PUBLIC_MAP_TILE_URL=$PUBLIC_MAP_TILE_URL PUBLIC_MAP_ATTRIBUTION=$PUBLIC_MAP_ATTRIBUTION \
	PUBLIC_GEOCODER_URL=$PUBLIC_GEOCODER_URL \
	BUILD_TARGET=node
# Every workspace's package.json must be present for a frozen install of the shared lockfile.
COPY package.json bun.lock ./
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
COPY mobile/package.json mobile/
COPY packages ./packages
COPY tools ./tools
RUN bun install --frozen-lockfile
COPY tsconfig.base.json ./
COPY apps ./apps
RUN bun run --cwd apps/web build

# adapter-node bundles devDependencies; the web app keeps all its packages there, so build/ is self-contained.
FROM oven/bun:1.3-slim
WORKDIR /app
COPY --from=build /repo/apps/web/build ./build
COPY --from=build /repo/apps/web/package.json ./
ENV NODE_ENV=production PORT=3000
EXPOSE 3000
CMD ["bun", "build/index.js"]
