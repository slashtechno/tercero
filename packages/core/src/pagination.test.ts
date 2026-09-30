import { getDb, usersRepo } from '@tercero/db';
import { placeListQuerySchema } from '@tercero/shared';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { listPlaces } from './places/list.ts';
import { createPlace } from './places/service.ts';
import { fixture, hasDb } from './test-db.ts';

type Page = { items: { id: string }[]; nextCursor: string | null };

/** Walks every page at limit 2; five rows must come back as 2, 2, 1 with each row seen exactly once. */
async function walk(fetchPage: (cursor: string | undefined) => Promise<Page>) {
	const sizes: number[] = [];
	const seen: string[] = [];
	let cursor: string | undefined;
	do {
		const page = await fetchPage(cursor);
		sizes.push(page.items.length);
		seen.push(...page.items.map((i) => i.id));
		cursor = page.nextCursor ?? undefined;
	} while (cursor && sizes.length < 10);
	return { sizes, unique: new Set(seen).size };
}

const details = (name: string, category: string, extra: object = {}) => ({
	name,
	categorySlug: category,
	location: { lat: 10, lng: 10 },
	description: '',
	address: '',
	website: '',
	phone: '',
	attributes: {},
	hours: null,
	tagSlugs: [],
	...extra,
});

describe.skipIf(!hasDb)('cursor pagination', () => {
	let f: Awaited<ReturnType<typeof fixture>>;
	const prefix = `pg${Date.now()}`;
	beforeAll(async () => {
		f = await fixture(prefix);
		for (let i = 0; i < 5; i++) {
			const place = await createPlace(
				f.ctx,
				f.community.id,
				details(`Zyxwv Café ${i}`, f.category.slug),
				null,
				{ userId: f.staff.id },
			);
			await f.ctx.repos.favorites.add(f.user.id, place.id);
			await f.ctx.repos.notifications.create(f.user.id, 'test', { n: i });
			await f.db.suggestion.create({
				data: {
					communityId: f.community.id,
					type: 'NEW_PLACE',
					payload: {},
					submittedById: f.user.id,
				},
			});
			await f.db.user.create({
				data: {
					authProvider: 'test',
					authSubject: `${prefix}-m${i}`,
					displayName: `${prefix}-member`,
				},
			});
		}
	});
	afterAll(async () => {
		await getDb().user.deleteMany({ where: { authSubject: { startsWith: `${prefix}-m` } } });
		await f.cleanup();
	});

	it('pages notifications', async () => {
		const r = await walk((cursor) =>
			f.ctx.repos.notifications.listForUser(f.user.id, { cursor, limit: 2 }),
		);
		expect(r).toEqual({ sizes: [2, 2, 1], unique: 5 });
	});

	it('pages favorites by place id', async () => {
		const r = await walk((cursor) => f.ctx.repos.favorites.list(f.user.id, { cursor, limit: 2 }));
		expect(r).toEqual({ sizes: [2, 2, 1], unique: 5 });
	});

	it("pages a member's own suggestions", async () => {
		const r = await walk((cursor) =>
			f.ctx.repos.suggestions.listForUser(f.user.id, { cursor, limit: 2 }),
		);
		expect(r).toEqual({ sizes: [2, 2, 1], unique: 5 });
	});

	it('pages admin user search', async () => {
		const r = await walk((cursor) =>
			usersRepo(getDb()).list({ q: `${prefix}-member`, cursor, limit: 2 }),
		);
		expect(r).toEqual({ sizes: [2, 2, 1], unique: 5 });
	});

	it('pages ranked search with an offset cursor and rejects a bad one', async () => {
		const query = (extra: object) =>
			placeListQuerySchema.parse({ q: 'zyxwv', limit: '2', ...extra });
		const r = await walk((cursor) => listPlaces(f.ctx, f.community, query({ cursor })));
		expect(r).toEqual({ sizes: [2, 2, 1], unique: 5 });
		await expect(listPlaces(f.ctx, f.community, query({ cursor: 'zzz' }))).rejects.toThrow();
	});

	it('finds an accented name without typing the accent, and the reverse', async () => {
		const plain = await listPlaces(
			f.ctx,
			f.community,
			placeListQuerySchema.parse({ q: 'zyxwv cafe' }),
		);
		const accented = await listPlaces(
			f.ctx,
			f.community,
			placeListQuerySchema.parse({ q: 'zyxwv café' }),
		);
		expect(plain.items).toHaveLength(5);
		expect(accented.items).toHaveLength(5);
	});
});
