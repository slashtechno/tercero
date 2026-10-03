import type { AuthProvider } from '@tercero/auth';
import { getDb } from '@tercero/db';
import type { StorageProvider } from '@tercero/storage';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createCtx } from '../context.ts';
import { createPlace } from '../places/service.ts';
import { fixture, hasDb } from '../test-db.ts';
import { findOrphanedAccounts, findPhotosMissingFiles } from './service.ts';

type Page<T> = { items: T[]; nextCursor: string | null; checked: number };

/** Walks every page of a check the way the admin UI does. */
async function walkAll<T>(scan: (cursor?: string) => Promise<Page<T>>) {
	const items: T[] = [];
	let checked = 0;
	let cursor: string | undefined;
	do {
		const page = await scan(cursor);
		items.push(...page.items);
		checked += page.checked;
		cursor = page.nextCursor ?? undefined;
	} while (cursor);
	return { items, checked };
}

describe.skipIf(!hasDb)('maintenance: accounts the provider no longer has', () => {
	const prefix = `mt${Date.now()}`;
	const db = getDb();
	const subject = (n: number) => `${prefix}-${n}`;
	const gone = new Set([subject(1), subject(3)]);
	const auth = (fail = false): AuthProvider =>
		({
			name: 'test',
			existingSubjects: async (subjects: string[]) => {
				if (fail) throw new Error('provider down');
				return new Set(subjects.filter((s) => !gone.has(s)));
			},
		}) as unknown as AuthProvider;

	beforeAll(async () => {
		for (let i = 0; i < 5; i++)
			await db.user.create({
				data: { authProvider: 'test', authSubject: subject(i), displayName: `u${i}` },
			});
		// A deleted account and another provider's account must never be reported.
		await db.user.create({
			data: {
				authProvider: 'test',
				authSubject: subject(8),
				displayName: 'x',
				deletedAt: new Date(),
			},
		});
		await db.user.create({
			data: { authProvider: 'other', authSubject: subject(9), displayName: 'o' },
		});
	});
	afterAll(async () => {
		await db.user.deleteMany({ where: { authSubject: { startsWith: prefix } } });
	});

	it('reports exactly the live accounts missing at the provider, across pages', async () => {
		const ctx = createCtx({ auth: auth() });
		const result = await walkAll((cursor) => findOrphanedAccounts(ctx, { cursor, limit: 2 }));
		const mine = result.items.filter((u) => u.displayName.startsWith('u') && gone.size);
		const found = (
			await db.user.findMany({
				where: { id: { in: result.items.map((u) => u.id) }, authSubject: { startsWith: prefix } },
			})
		)
			.map((u) => u.authSubject)
			.sort();
		expect(found).toEqual([subject(1), subject(3)]);
		expect(mine.length).toBeGreaterThanOrEqual(2);
		expect(result.checked).toBeGreaterThanOrEqual(5);
		expect(result.items.every((u) => !('authSubject' in u))).toBe(true);
	});

	it('refuses to guess when the provider cannot be reached', async () => {
		const ctx = createCtx({ auth: auth(true) });
		await expect(findOrphanedAccounts(ctx, { limit: 50 })).rejects.toThrow('provider down');
	});
});

describe.skipIf(!hasDb)('maintenance: photos whose file is missing', () => {
	let f: Awaited<ReturnType<typeof fixture>>;
	const stored = new Set<string>();
	const storage = {
		name: 'fake',
		exists: async (key: string) => stored.has(key),
	} as unknown as StorageProvider;

	beforeAll(async () => {
		f = await fixture(`mp${Date.now()}`);
		const place = await createPlace(
			f.ctx,
			f.community.id,
			{
				name: 'Photo place',
				categorySlug: f.category.slug,
				location: { lat: 1, lng: 1 },
				description: '',
				address: '',
				website: '',
				phone: '',
				attributes: {},
				hours: null,
				tagSlugs: [],
			},
			null,
			{ userId: f.staff.id },
		);
		for (let i = 0; i < 4; i++) {
			const key = `places/${place.id}/${i}.webp`;
			if (i % 2 === 0) stored.add(key); // 0 and 2 exist; 1 and 3 are gone
			await f.db.placeImage.create({
				data: {
					placeId: place.id,
					storageKey: key,
					contentType: 'image/webp',
					width: 10,
					height: 10,
					bytes: 10,
					alt: `p${i}`,
					uploadedById: f.user.id,
					status: 'APPROVED',
				},
			});
		}
	});
	afterAll(() => f.cleanup());

	it('reports the records with no file, across pages, without exposing storage keys', async () => {
		const ctx = { ...f.ctx, storage };
		const result = await walkAll((cursor) => findPhotosMissingFiles(ctx, { cursor, limit: 2 }));
		const mine = result.items.filter((i) => i.place.community.slug === f.community.slug);
		const alts = (await f.db.placeImage.findMany({ where: { id: { in: mine.map((i) => i.id) } } }))
			.map((i) => i.alt)
			.sort();
		expect(alts).toEqual(['p1', 'p3']);
		expect(mine.every((i) => !('storageKey' in i))).toBe(true);
	});

	it('does not treat a failing storage check as "missing"', async () => {
		const broken = {
			...storage,
			exists: async () => {
				throw new Error('403');
			},
		} as unknown as StorageProvider;
		await expect(
			findPhotosMissingFiles({ ...f.ctx, storage: broken }, { limit: 50 }),
		).rejects.toThrow('403');
	});
});
