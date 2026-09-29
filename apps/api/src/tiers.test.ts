import { describe, expect, it } from 'vitest';

process.env.NODE_ENV = 'test';
process.env.DATABASE_URL ??= 'postgresql://unused:unused@localhost:5432/unused';
const { app } = await import('./app.ts');

const TIERS = ['public', 'me', 'staff', 'admin'];

describe('route tiers', () => {
	const routes = app.routes.filter((r) => r.method !== 'ALL');

	it('registers every route under exactly one tier prefix', () => {
		for (const r of routes) {
			const tier = r.path.split('/')[1];
			expect(TIERS, `${r.method} ${r.path} is outside all tiers`).toContain(tier);
		}
	});

	it('scopes every staff route to a community', () => {
		for (const r of routes.filter((r) => r.path.startsWith('/staff/'))) {
			expect(r.path, `${r.method} ${r.path} must include :communityId`).toMatch(
				/^\/staff\/communities\/:communityId(\/|$)/,
			);
		}
	});

	it('rejects unauthenticated member/staff/admin requests with 401', async () => {
		for (const path of [
			'/me',
			'/me/suggestions',
			'/staff/communities/x/suggestions',
			'/admin/users',
		]) {
			const res = await app.request(path);
			expect(res.status, path).toBe(401);
		}
	});

	it('answers health publicly', async () => {
		const res = await app.request('/public/health');
		expect(res.status).toBe(200);
	});
});
