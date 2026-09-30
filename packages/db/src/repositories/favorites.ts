import type { Db } from '../client.ts';
import type { Prisma } from '../generated/client.ts';
import { dateKey, keyset, toPage } from './pagination.ts';
import { placeSummarySelect } from './places.ts';

export function favoritesRepo(db: Db) {
	return {
		/** Newest first. A favorite has no id of its own, so its `placeId` plays that part in the cursor. */
		async list(userId: string, q: { cursor?: string; limit: number }) {
			const rows = await db.favorite.findMany({
				where: {
					userId,
					place: { status: 'PUBLISHED' },
					AND: keyset<Prisma.FavoriteWhereInput>(q.cursor, {
						field: 'createdAt',
						dir: 'desc',
						date: true,
						idField: 'placeId',
					}),
				},
				include: {
					place: { select: { ...placeSummarySelect, community: { select: { slug: true } } } },
				},
				orderBy: [{ createdAt: 'desc' }, { placeId: 'desc' }],
				take: q.limit + 1,
			});
			return toPage(
				rows.map((f) => ({ ...f, id: f.placeId })),
				q.limit,
				(f) => dateKey(f.createdAt),
			);
		},
		add(userId: string, placeId: string) {
			return db.favorite.upsert({
				where: { userId_placeId: { userId, placeId } },
				create: { userId, placeId },
				update: {},
			});
		},
		remove(userId: string, placeId: string) {
			return db.favorite.deleteMany({ where: { userId, placeId } });
		},
		isFavorite(userId: string, placeId: string) {
			return db.favorite
				.findUnique({ where: { userId_placeId: { userId, placeId } }, select: { placeId: true } })
				.then(Boolean);
		},
	};
}
