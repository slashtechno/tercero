FROM oven/bun:1.3 AS build
WORKDIR /repo
ARG PUBLIC_API_BASE_URL
ARG PUBLIC_CLERK_PUBLISHABLE_KEY
ENV PUBLIC_API_BASE_URL=$PUBLIC_API_BASE_URL PUBLIC_CLERK_PUBLISHABLE_KEY=$PUBLIC_CLERK_PUBLISHABLE_KEY PUBLIC_BUILD_TARGET=node BUILD_TARGET=node
COPY package.json bun.lock ./
COPY apps ./apps
COPY packages ./packages
COPY tools ./tools
RUN bun install --frozen-lockfile
RUN bun run db:generate && bun run --cwd apps/web build

FROM oven/bun:1.3-slim
WORKDIR /app
COPY --from=build /repo/apps/web/build ./build
COPY --from=build /repo/apps/web/package.json ./
ENV NODE_ENV=production PORT=3000
EXPOSE 3000
CMD ["bun", "build/index.js"]
