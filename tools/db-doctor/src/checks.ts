import type { Db } from '@tercero/db';

export type Check = {
	name: string;
	run: (db: Db) => Promise<{ count: number; detail?: string }>;
	/** Optional automatic repair. Only for cases that are unambiguous. */
	fix?: (db: Db) => Promise<void>;
};

const DAYS = 24 * 60 * 60 * 1000;

/** Add a check here when a new failure mode appears. Keep each one a single query. */
export const checks: Check[] = [
	{
		name: 'pending suggestions older than 30 days',
		run: async (db) => ({
			count: await db.suggestion.count({
				where: { status: 'PENDING', createdAt: { lt: new Date(Date.now() - 30 * DAYS) } },
			}),
		}),
	},
	{
		// Review claims the suggestion before applying it; a crash in between leaves this state.
		name: 'approved new-place suggestions with no place',
		run: async (db) => ({
			count: await db.suggestion.count({
				where: { status: 'APPROVED', type: 'NEW_PLACE', placeId: null },
			}),
		}),
	},
	{
		name: 'pending images older than 30 days',
		run: async (db) => ({
			count: await db.placeImage.count({
				where: { status: 'PENDING', createdAt: { lt: new Date(Date.now() - 30 * DAYS) } },
			}),
		}),
	},
	{
		name: 'rejected images still stored (should be purged)',
		run: async (db) => ({ count: await db.placeImage.count({ where: { status: 'REJECTED' } }) }),
		// Rejected images are deleted through core.deleteImage so the storage object goes too;
		// db-doctor only reports them because it has no storage credentials by default.
	},
	{
		name: 'favorites of soft-deleted users',
		run: async (db) => ({
			count: await db.favorite.count({ where: { user: { deletedAt: { not: null } } } }),
		}),
		fix: async (db) => {
			await db.favorite.deleteMany({ where: { user: { deletedAt: { not: null } } } });
		},
	},
	{
		name: 'no admin at all (run db:grant-admin)',
		run: async (db) => ({
			count: (await db.user.count({ where: { role: 'ADMIN' } })) === 0 ? 1 : 0,
		}),
	},
	{
		name: 'follows by soft-deleted users',
		run: async (db) => ({
			count: await db.communityFollow.count({ where: { user: { deletedAt: { not: null } } } }),
		}),
		fix: async (db) => {
			await db.communityFollow.deleteMany({ where: { user: { deletedAt: { not: null } } } });
		},
	},
	{
		name: 'published places without an approved image',
		run: async (db) => ({
			count: await db.place.count({
				where: { status: 'PUBLISHED', images: { none: { status: 'APPROVED' } } },
			}),
		}),
	},
];
