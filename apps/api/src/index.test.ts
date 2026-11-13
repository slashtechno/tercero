import { describe, expect, it } from 'vitest';

process.env.NODE_ENV = 'test';
process.env.DATABASE_URL ??= 'postgresql://unused:unused@localhost:5432/unused';
const { default: vercelApp } = await import('./index.ts');

describe('Vercel entry', () => {
	it('serves the API under /api only', async () => {
		expect((await vercelApp.request('/api/public/health')).status).toBe(200);
		expect((await vercelApp.request('/public/health')).status).toBe(404);
	});
});
