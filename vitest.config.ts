import { config as loadEnv } from 'dotenv';
import { defineConfig } from 'vitest/config';

// Integration tests read DATABASE_URL from the root .env (CI sets it in the workflow instead).
loadEnv();

export default defineConfig({
	test: {
		include: [
			'packages/*/src/**/*.test.ts',
			'apps/api/src/**/*.test.ts',
			'apps/web/src/lib/**/*.test.ts',
			'tools/*/src/**/*.test.ts',
		],
		environment: 'node',
		fileParallelism: false, // integration tests share one database
	},
});
