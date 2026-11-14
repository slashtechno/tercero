import { getDb } from '@tercero/db';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

// A members-only amenity (the Wi-Fi password) must not appear in any answer to an anonymous caller.
const hasDb = Boolean(process.env.DATABASE_URL);
process.env.AUTH_PROVIDER = 'dev';
process.env.NODE_ENV = 'test';

describe.skipIf(!hasDb)('members-only amenities', async () => {
	const { app } = await import('./app.ts');
	const stamp = Date.now();
	const user = `secret-member-${stamp}`;
	const slug = `secret-${stamp}`;

	beforeAll(async () => {
		const db = getDb();
		// Its own category: CI migrates the database but does not seed it.
		const category = await db.category.create({ data: { slug, name: 'Secret test' } });
		const community = await db.community.create({
			data: { slug, name: 'Secret test', lat: 0, lng: 0 },
		});
		await db.place.create({
			data: {
				communityId: community.id,
				categoryId: category.id,
				slug: 'cafe',
				name: 'Test cafe',
				lat: 0,
				lng: 0,
				attributes: { wifi: true, wifiPassword: 'hunter2' },
			},
		});
	});
	afterAll(async () => {
		const db = getDb();
		await db.place.deleteMany({ where: { community: { slug } } });
		await db.community.deleteMany({ where: { slug } });
		await db.category.deleteMany({ where: { slug } });
		await db.user.deleteMany({ where: { authSubject: user } });
	});

	const paths = [`/public/communities/${slug}/places`, `/public/communities/${slug}/places/cafe`];

	it('hides the password from anonymous callers', async () => {
		for (const path of paths) {
			const res = await app.request(path);
			expect(res.status).toBe(200);
			expect(await res.text()).not.toContain('hunter2');
		}
	});
	it('shows the password to signed-in callers', async () => {
		for (const path of paths) {
			const res = await app.request(path, { headers: { 'x-dev-user': user } });
			expect(await res.text()).toContain('hunter2');
		}
	});
	it('refuses to filter by a members-only or unknown field, so a guess cannot reveal the value', async () => {
		const list = `/public/communities/${slug}/places`;
		for (const query of ['wifiPassword=hunter2', 'nosuchfield=true', 'wifi=maybe', 'price=bogus']) {
			const res = await app.request(`${list}?amenity=${query}`);
			expect(res.status, query).toBe(400);
		}
		expect((await app.request(`${list}?amenity=wifi=true`)).status).toBe(200);
	});
});
