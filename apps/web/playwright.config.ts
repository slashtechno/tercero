import { defineConfig, devices } from '@playwright/test';

/**
 * Browser smoke test of the core loop. Needs Postgres up (`bun run infra:up`) and a migrated, seeded DB.
 * Starts the API and web dev servers itself. Run: `bun run e2e` (from the repo root).
 */
export default defineConfig({
	testDir: 'e2e',
	timeout: 60_000,
	// Chromium with a phone viewport (WebKit would need an extra browser download).
	use: { baseURL: 'http://localhost:5173', ...devices['Pixel 7'], browserName: 'chromium' },
	webServer: [
		{
			command: 'bun --env-file=../../.env src/serve.ts',
			cwd: '../api',
			url: 'http://localhost:8787/public/health',
			reuseExistingServer: true,
		},
		{
			command: 'bun run dev --port 5173',
			url: 'http://localhost:5173/',
			reuseExistingServer: true,
		},
	],
});
