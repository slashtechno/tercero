import type { Db } from '@tercero/db';

export type Check = {
	name: string;
	/** How many rows have the problem. 0 means healthy. */
	count: (db: Db) => Promise<number>;
	/** Optional automatic repair. Only for cases that are unambiguous. */
	fix?: (db: Db) => Promise<void>;
};

const DAYS = 24 * 60 * 60 * 1000;
const olderThan30Days = () => ({ lt: new Date(Date.now() - 30 * DAYS) });
/** Rows that belong to an account that was deleted. */
const ofDeletedUser = { user: { deletedAt: { not: null } } };

/** Add a check here when a new failure mode appears. Keep each one a single query. */
export const checks: Check[] = [
	{
		name: 'pending suggestions older than 30 days',
		count: (db) =>
			db.suggestion.count({ where: { status: 'PENDING', createdAt: olderThan30Days() } }),
	},
	{
		// Review claims the suggestion before applying it; a crash in between leaves this state.
		name: 'approved new-place suggestions with no place',
		count: (db) =>
			db.suggestion.count({ where: { status: 'APPROVED', type: 'NEW_PLACE', placeId: null } }),
	},
	{
		name: 'pending images older than 30 days',
		count: (db) =>
			db.placeImage.count({ where: { status: 'PENDING', createdAt: olderThan30Days() } }),
	},
	{
		// Rejecting a photo now deletes it. These are from before that. Their files then show up in Admin → Maintenance.
		name: 'rejected images (rejecting now deletes them)',
		count: (db) => db.placeImage.count({ where: { status: 'REJECTED' } }),
		fix: async (db) => {
			await db.placeImage.deleteMany({ where: { status: 'REJECTED' } });
		},
	},
	{
		name: 'favorites of soft-deleted users',
		count: (db) => db.favorite.count({ where: ofDeletedUser }),
		fix: async (db) => {
			await db.favorite.deleteMany({ where: ofDeletedUser });
		},
	},
	{
		name: 'follows by soft-deleted users',
		count: (db) => db.communityFollow.count({ where: ofDeletedUser }),
		fix: async (db) => {
			await db.communityFollow.deleteMany({ where: ofDeletedUser });
		},
	},
	{
		name: 'no admin at all (run db:grant-admin)',
		count: async (db) => ((await db.user.count({ where: { role: 'ADMIN' } })) === 0 ? 1 : 0),
	},
	{
		name: 'published places without an address (Staff → Places → Edit → Use address at pin)',
		count: (db) => db.place.count({ where: { status: 'PUBLISHED', address: '' } }),
	},
	{
		name: 'published places without an approved image',
		count: (db) =>
			db.place.count({ where: { status: 'PUBLISHED', images: { none: { status: 'APPROVED' } } } }),
	},
];
