import { afterAll, describe, expect, it } from 'vitest';
import { getDb } from '../client.ts';
import { rateLimitsRepo } from './rate-limits.ts';

const hasDb = Boolean(process.env.DATABASE_URL);
const prefix = `test-${Date.now()}-`;

describe.skipIf(!hasDb)('rateLimitsRepo', () => {
	const db = getDb();
	const repo = rateLimitsRepo(db);
	afterAll(() => db.rateLimitHit.deleteMany({ where: { key: { startsWith: prefix } } }));

	it('counts requests inside one window and keeps keys apart', async () => {
		expect((await repo.hit(`${prefix}a`, 60)).hits).toBe(1);
		expect((await repo.hit(`${prefix}a`, 60)).hits).toBe(2);
		expect((await repo.hit(`${prefix}b`, 60)).hits).toBe(1);
	});

	it('does not lose counts when requests arrive at once', async () => {
		const results = await Promise.all(
			Array.from({ length: 20 }, () => repo.hit(`${prefix}race`, 60)),
		);
		expect(Math.max(...results.map((r) => r.hits))).toBe(20);
	});

	it('starts again at 1 after the window ends', async () => {
		await repo.hit(`${prefix}old`, 60);
		await db.rateLimitHit.update({
			where: { key: `${prefix}old` },
			data: { resetAt: new Date(Date.now() - 1000) },
		});
		expect((await repo.hit(`${prefix}old`, 60)).hits).toBe(1);
	});

	it('takes a count back, never below zero, and resets a key', async () => {
		await repo.hit(`${prefix}u`, 60);
		await repo.undo(`${prefix}u`);
		await repo.undo(`${prefix}u`);
		expect((await db.rateLimitHit.findUnique({ where: { key: `${prefix}u` } }))?.hits).toBe(0);
		await repo.reset(`${prefix}u`);
		expect(await db.rateLimitHit.findUnique({ where: { key: `${prefix}u` } })).toBeNull();
	});

	it('removes counters that ended long ago and keeps recent ones', async () => {
		await repo.hit(`${prefix}stale`, 60);
		await repo.hit(`${prefix}fresh`, 60);
		await db.rateLimitHit.update({
			where: { key: `${prefix}stale` },
			data: { resetAt: new Date(Date.now() - 2 * 3600_000) },
		});
		await repo.deleteOld();
		expect(await db.rateLimitHit.findUnique({ where: { key: `${prefix}stale` } })).toBeNull();
		expect(await db.rateLimitHit.findUnique({ where: { key: `${prefix}fresh` } })).not.toBeNull();
	});
});
