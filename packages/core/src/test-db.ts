import { getDb } from '@tercero/db';
import type { EmailMessage } from '@tercero/notify';
import type { PlaceDetails } from '@tercero/shared';
import { type Ctx, createCtx } from './context.ts';

/**
 * Helper for DB-backed service tests. Each test file creates its own community and users under a
 * unique prefix and removes them in `afterAll`, so files can run against one shared database.
 * Tests are skipped when DATABASE_URL is not set (see `describe.skipIf`).
 */
export const hasDb = Boolean(process.env.DATABASE_URL);

/** Where this test file's city is. The pin decides the city, so files that share a database must be far apart. */
const here = { lat: Math.random() * 100 - 50, lng: Math.random() * 340 - 170 };
/** A point this far north of the centre of the test city, whose radius is 25 km. */
export const north = (km: number) => ({ lat: here.lat + km / 111.2, lng: here.lng });

/** A complete place payload with empty optional fields. `extra` overrides any of them. */
export const placeInput = (name: string, extra: Partial<PlaceDetails> = {}): PlaceDetails => ({
	name,
	categorySlug: 'cafe',
	location: here,
	description: '',
	address: '',
	website: '',
	phone: '',
	attributes: {},
	hours: null,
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
		data: { slug: `${prefix}-community`, name: `${prefix} town`, ...here },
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
		await db.user.deleteMany({ where: { id: { in: [user.id, staff.id] } } });
	};
	return { ctx, db, community, user, staff, outbox, cleanup };
}
