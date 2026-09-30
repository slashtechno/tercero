import { getDb, notificationsRepo } from '@tercero/db';
import { afterAll, describe, expect, it } from 'vitest';
import { hasDb } from './test-db.ts';

// Five rows at limit 2 must come back as pages of 2, 2, 1 with every row seen exactly once.
describe.skipIf(!hasDb)('cursor pagination', () => {
	const subject = `paging-${Date.now()}`;
	afterAll(async () => {
		await getDb().user.deleteMany({ where: { authProvider: 'test', authSubject: subject } });
	});

	it('pages notifications without gaps or repeats', async () => {
		const db = getDb();
		const user = await db.user.create({
			data: { authProvider: 'test', authSubject: subject, displayName: 'Paging' },
		});
		const repo = notificationsRepo(db);
		for (let i = 0; i < 5; i++) await repo.create(user.id, 'test', { n: i });

		const sizes: number[] = [];
		const seen: string[] = [];
		let cursor: string | undefined;
		do {
			const page = await repo.listForUser(user.id, { cursor, limit: 2 });
			sizes.push(page.items.length);
			seen.push(...page.items.map((n) => n.id));
			cursor = page.nextCursor ?? undefined;
		} while (cursor);

		expect(sizes).toEqual([2, 2, 1]);
		expect(new Set(seen).size).toBe(5);
	});
});
