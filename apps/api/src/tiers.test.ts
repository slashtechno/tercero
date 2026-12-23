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

	it('rejects unauthenticated member/staff/admin requests with 401', async () => {
		for (const path of ['/me', '/me/contributions', '/staff/suggestions', '/admin/users']) {
			const res = await app.request(path);
			expect(res.status, path).toBe(401);
		}
	});

	it('refuses a notice that the sign-in provider did not sign', async () => {
		const res = await app.request('/public/account-notices', {
			method: 'POST',
			body: JSON.stringify({ type: 'user.deleted', data: { id: 'user_1' } }),
		});
		expect(res.status).toBe(400);
	});

	it('answers health publicly, with security headers', async () => {
		const res = await app.request('/public/health');
		expect(res.status).toBe(200);
		expect(res.headers.get('x-content-type-options')).toBe('nosniff');
		expect(res.headers.get('cross-origin-resource-policy')).toBe('cross-origin');
	});

	it('refuses oversized bodies with the error envelope', async () => {
		const res = await app.request('/public/health', {
			method: 'POST',
			headers: { 'content-length': String(10 * 1024 * 1024) },
			body: 'x'.repeat(10 * 1024 * 1024),
		});
		expect(res.status).toBe(413);
		expect((await res.json()).error.code).toBe('TOO_LARGE');
	});
});
