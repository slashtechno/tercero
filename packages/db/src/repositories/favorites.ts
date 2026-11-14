import type { Db } from '../client.ts';
import type { Prisma } from '../generated/client.ts';
import { createdAtWindow, toDatePage } from './pagination.ts';
import { placeSummarySelect } from './places.ts';

export function favoritesRepo(db: Db) {
	return {
		/** Newest first. A favorite has no id of its own, so its `placeId` plays that part in the cursor. */
		async list(userId: string, q: { cursor?: string; limit: number }) {
			const rows = await db.favorite.findMany({
				...createdAtWindow<Prisma.FavoriteWhereInput>(
					q,
					'desc',
					{ userId, place: { status: 'PUBLISHED' } },
					'placeId',
				),
				include: {
					place: { select: { ...placeSummarySelect, community: { select: { slug: true } } } },
				},
			});
			return toDatePage(
				rows.map((f) => ({ ...f, id: f.placeId })),
				q.limit,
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
