import { resolve } from 'node:path';
import { config as loadEnv } from 'dotenv';
import { defineConfig, env } from 'prisma/config';

// The repo has ONE .env at the root; Prisma runs from packages/db, so load it explicitly.
loadEnv({ path: resolve(import.meta.dirname, '../../.env') });

export default defineConfig({
	schema: 'prisma/schema.prisma',
	migrations: { path: 'prisma/migrations', seed: 'bun run prisma/seed.ts' },
	datasource: { url: env('DATABASE_URL') },
});
