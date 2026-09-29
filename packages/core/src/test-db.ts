import { getDb } from '@tercero/db';
import { type Ctx, createCtx } from './context.ts';

/**
 * Helper for DB-backed service tests. Each test file creates its own community/category/user under a
 * unique prefix and removes them in `afterAll`, so files can run against one shared database.
 * Tests are skipped when DATABASE_URL is not set (see `describe.skipIf`).
 */
export const hasDb = Boolean(process.env.DATABASE_URL);

export async function fixture(prefix: string) {
	const ctx: Ctx = createCtx();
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
		data: { authProvider: 'test', authSubject: `${prefix}-user`, displayName: prefix },
	});
	const cleanup = async () => {
		await db.place.deleteMany({ where: { communityId: community.id } });
		await db.suggestion.deleteMany({ where: { communityId: community.id } });
		await db.community.delete({ where: { id: community.id } });
		await db.category.delete({ where: { id: category.id } });
		await db.user.delete({ where: { id: user.id } });
	};
	return { ctx, db, community, category, user, cleanup };
}
