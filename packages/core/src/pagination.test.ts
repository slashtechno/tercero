import { getDb, usersRepo } from '@tercero/db';
import { encodeCursor, placeListQuerySchema } from '@tercero/shared';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { listPlaces } from './places/list.ts';
import { createPlace } from './places/service.ts';
import { fixture, hasDb, placeInput } from './test-db.ts';

type Page = { items: { id: string }[]; nextCursor: string | null };

/** Walks every page from `start`; returns the page sizes and every id seen, in order. */
async function walk(fetchPage: (cursor: string | undefined) => Promise<Page>, start?: string) {
	const sizes: number[] = [];
	const ids: string[] = [];
	let cursor = start;
	do {
		const page = await fetchPage(cursor);
		sizes.push(page.items.length);
		ids.push(...page.items.map((i) => i.id));
		cursor = page.nextCursor ?? undefined;
	} while (cursor && sizes.length < 10);
	return { sizes, ids, unique: new Set(ids).size };
}

const details = (name: string, category: string, extra: object = {}) => ({
	...placeInput(name, category, { location: { lat: 10, lng: 10 } }),
	...extra,
});

const everyDay = (open: string, close: string) =>
	Object.fromEntries(
		['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'].map((d) => [d, [{ open, close }]]),
	);
const closedAllWeek = Object.fromEntries(
	['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'].map((d) => [d, []]),
);

/** Five places named `<word> Café 0..4`, each favorited, with notifications and suggestions for the user. */
async function seed(f: Awaited<ReturnType<typeof fixture>>, word: string) {
	for (let i = 0; i < 5; i++) {
		const place = await createPlace(
			f.ctx,
			f.community.id,
			details(`${word} Café ${i}`, f.category.slug),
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
	}
}

describe.skipIf(!hasDb)('cursor pagination', () => {
	let f: Awaited<ReturnType<typeof fixture>>;
	const prefix = `pg${Date.now()}`;
	const query = (extra: object) =>
		placeListQuerySchema.parse({
			communityId: f.community.id,
			q: 'zyxwv',
			limit: '2',
			...extra,
		});

	beforeAll(async () => {
		f = await fixture(prefix);
		await seed(f, 'Zyxwv');
		for (let i = 0; i < 5; i++) {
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

	// Five rows at limit 2 must come back as pages of 2, 2, 1 with each row seen exactly once.
	it.each([
		['notifications', () => f.ctx.repos.notifications.listForUser.bind(null, f.user.id)],
		['favorites', () => f.ctx.repos.favorites.list.bind(null, f.user.id)],
		["a member's suggestions", () => f.ctx.repos.suggestions.listForUser.bind(null, f.user.id)],
	])('pages %s', async (_name, pick) => {
		const list = pick() as (q: { cursor?: string; limit: number }) => Promise<Page>;
		const r = await walk((cursor) => list({ cursor, limit: 2 }));
		expect(r.sizes).toEqual([2, 2, 1]);
		expect(r.unique).toBe(5);
	});

	it('pages admin user search', async () => {
		const r = await walk((cursor) =>
			usersRepo(getDb()).list({ q: `${prefix}-member`, cursor, limit: 2 }),
		);
		expect(r.sizes).toEqual([2, 2, 1]);
		expect(r.unique).toBe(5);
	});

	it('pages place lists by name and by relevance', async () => {
		const byName = await walk((cursor) =>
			listPlaces(
				f.ctx,
				placeListQuerySchema.parse({
					communityId: f.community.id,
					limit: '2',
					...(cursor && { cursor }),
				}),
			),
		);
		expect(byName.sizes).toEqual([2, 2, 1]);
		const ranked = await walk((cursor) => listPlaces(f.ctx, query({ ...(cursor && { cursor }) })));
		expect(ranked.sizes).toEqual([2, 2, 1]);
		expect(ranked.unique).toBe(5);
	});

	it('rejects malformed cursors and ranked cursors that hold a name', async () => {
		expect(() => query({ cursor: 'zzz' })).toThrow();
		const nameCursor = encodeCursor('Some name', 'some-id');
		await expect(listPlaces(f.ctx, query({ cursor: nameCursor }))).rejects.toThrow();
	});

	it('finds an accented name without typing the accent, and the reverse', async () => {
		const find = (q: string) =>
			listPlaces(f.ctx, placeListQuerySchema.parse({ communityId: f.community.id, q }));
		expect((await find('zyxwv cafe')).items).toHaveLength(5);
		expect((await find('zyxwv café')).items).toHaveLength(5);
	});

	it('folds stacked diacritics and letters that do not decompose', async () => {
		const add = (name: string) =>
			createPlace(f.ctx, f.community.id, details(name, f.category.slug), null, {
				userId: f.staff.id,
			});
		await add('Qwxzy Quán Cà Phê Ếch');
		await add('Qwxzy Łódź Ørsted');
		const find = (q: string) =>
			listPlaces(f.ctx, placeListQuerySchema.parse({ communityId: f.community.id, q }));
		for (const q of ['qwxzy quan ca phe ech', 'qwxzy quán cà phê ếch'])
			expect((await find(q)).items).toHaveLength(1);
		for (const q of ['qwxzy lodz orsted', 'qwxzy łódź ørsted'])
			expect((await find(q)).items).toHaveLength(1);
	});
});

// These tests delete and add rows between pages, so they get a community of their own.
describe.skipIf(!hasDb)('cursor pagination while rows change', () => {
	let f: Awaited<ReturnType<typeof fixture>>;
	beforeAll(async () => {
		f = await fixture(`pc${Date.now()}`);
		await seed(f, 'Qwertz');
	});
	afterAll(() => f.cleanup());
	const ranked = (cursor?: string) =>
		listPlaces(
			f.ctx,
			placeListQuerySchema.parse({
				communityId: f.community.id,
				q: 'qwertz',
				limit: '2',
				...(cursor && { cursor }),
			}),
		);

	it('ranked pages lose nothing when the cursor row is deleted and a new match appears', async () => {
		const first = await ranked();
		const everyId = (await walk(ranked)).ids;
		const seen = first.items.map((p) => p.id);
		const cursorRow = seen.at(-1) as string;
		await f.db.place.delete({ where: { id: cursorRow } });
		await createPlace(f.ctx, f.community.id, details('Qwertz Café new', f.category.slug), null, {
			userId: f.staff.id,
		});
		const rest = (await walk(ranked, first.nextCursor ?? undefined)).ids;
		for (const id of everyId.filter((id) => !seen.includes(id))) expect(rest).toContain(id);
		for (const id of seen) expect(rest).not.toContain(id);
	});

	it('favorites pages lose nothing when the cursor favorite is removed', async () => {
		const list = (cursor?: string) => f.ctx.repos.favorites.list(f.user.id, { cursor, limit: 2 });
		const first = await list();
		const before = (await walk(list)).ids;
		const seen = first.items.map((p) => p.id);
		await f.ctx.repos.favorites.remove(f.user.id, seen.at(-1) as string);
		const rest = (await walk(list, first.nextCursor ?? undefined)).ids;
		expect(rest.sort()).toEqual(before.filter((id) => !seen.includes(id)).sort());
	});
});

describe.skipIf(!hasDb)('open-now listing', () => {
	let f: Awaited<ReturnType<typeof fixture>>;
	beforeAll(async () => {
		f = await fixture(`po${Date.now()}`);
		const add = (name: string, hours: object | null) =>
			createPlace(f.ctx, f.community.id, details(name, f.category.slug, { hours }), null, {
				userId: f.staff.id,
			});
		// Closed-all-week places sort first by name, so a filter that only looks at one database page finds nothing.
		for (let i = 0; i < 4; i++) await add(`A closed ${i}`, closedAllWeek);
		for (let i = 0; i < 3; i++) await add(`Z open ${i}`, everyDay('00:00', '00:00'));
	});
	afterAll(() => f.cleanup());

	it('fills each page with open places instead of returning empty or short pages', async () => {
		const list = (cursor?: string) =>
			listPlaces(
				f.ctx,
				placeListQuerySchema.parse({
					communityId: f.community.id,
					openNow: 'true',
					limit: '2',
					...(cursor && { cursor }),
				}),
			);
		const r = await walk(list);
		expect(r.sizes).toEqual([2, 1]);
		expect(r.unique).toBe(3);
	});
});
