import { getDb } from '@tercero/db';
import type { EmailMessage } from '@tercero/notify';
import type { PlaceDetails } from '@tercero/shared';
import { type Ctx, createCtx } from './context.ts';

/**
 * Helper for DB-backed service tests. Each test file creates its own community/category/user under a
 * unique prefix and removes them in `afterAll`, so files can run against one shared database.
 * Tests are skipped when DATABASE_URL is not set (see `describe.skipIf`).
 */
export const hasDb = Boolean(process.env.DATABASE_URL);

/** A complete place payload with empty optional fields. `extra` overrides any of them. */
export const placeInput = (
	name: string,
	categorySlug: string,
	extra: Partial<PlaceDetails> = {},
): PlaceDetails => ({
	name,
	categorySlug,
	location: { lat: 1, lng: 1 },
	description: '',
	address: '',
	website: '',
	phone: '',
	attributes: {},
	hours: null,
	tagSlugs: [],
	...extra,
});

export async function fixture(prefix: string) {
	/** Emails "sent" during the test, instead of printing them. */
	const outbox: EmailMessage[] = [];
	const ctx: Ctx = createCtx({
		email: { name: 'test', send: async (m) => void outbox.push(m) },
	});
	const db = getDb();
	const community = await db.community.create({
		data: { slug: `${prefix}-community`, name: `${prefix} town`, lat: 0, lng: 0 },
	});
	const category = await db.category.upsert({
		where: { slug: `${prefix}-cat` },
		create: { slug: `${prefix}-cat`, name: `${prefix} category` },
		update: {},
	});
	const user = await db.user.create({
		data: {
			authProvider: 'test',
			authSubject: `${prefix}-user`,
			displayName: prefix,
			email: `${prefix}@example.test`,
		},
	});
	const staff = await db.user.create({
		data: { authProvider: 'test', authSubject: `${prefix}-staff`, displayName: `${prefix} staff` },
	});
	const cleanup = async () => {
		await db.place.deleteMany({ where: { communityId: community.id } });
		await db.suggestion.deleteMany({ where: { communityId: community.id } });
		await db.community.delete({ where: { id: community.id } });
		await db.category.delete({ where: { id: category.id } });
		await db.user.deleteMany({ where: { id: { in: [user.id, staff.id] } } });
	};
	return { ctx, db, community, category, user, staff, outbox, cleanup };
}
