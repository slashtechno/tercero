import { getDb } from '@tercero/db';
import { Hono } from 'hono';
import { afterAll, describe, expect, it } from 'vitest';
import { rateLimit } from './rate-limit.ts';

const hasDb = Boolean(process.env.DATABASE_URL);
const name = `test-${Date.now()}`;

describe.skipIf(!hasDb)('rateLimit', () => {
	afterAll(() => getDb().rateLimitHit.deleteMany({ where: { key: { startsWith: name } } }));

	// Counts per "x-account" when present, otherwise per IP, like the real rules.
	const app = new Hono()
		.use(
			rateLimit({
				name,
				limit: 3,
				windowSeconds: 60,
				key: (c) => c.req.header('x-account') ?? c.req.header('x-forwarded-for') ?? 'none',
				skip: () => false,
			}),
		)
		.get('/', (c) => c.text('ok'));
	const call = (headers: Record<string, string>) => app.request('/', { headers });

	it('answers 429 with Retry-After and the API error shape after the limit', async () => {
		const who = { 'x-account': 'alice' };
		for (let i = 0; i < 3; i++) expect((await call(who)).status).toBe(200);
		const res = await call(who);
		expect(res.status).toBe(429);
		expect(res.headers.get('retry-after')).toBe('60');
		expect(await res.json()).toMatchObject({ error: { code: 'RATE_LIMITED' } });
	});

	it('counts accounts on a shared IP separately', async () => {
		const ip = { 'x-forwarded-for': '203.0.113.9' };
		for (let i = 0; i < 4; i++) await call({ ...ip, 'x-account': 'bob' });
		expect((await call({ ...ip, 'x-account': 'bob' })).status).toBe(429);
		expect((await call({ ...ip, 'x-account': 'carol' })).status).toBe(200);
	});
});
