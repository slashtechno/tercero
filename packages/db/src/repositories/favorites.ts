import type { Db } from '../client.ts';
import { toPage } from './pagination.ts';
import { placeSummarySelect } from './places.ts';

export function favoritesRepo(db: Db) {
	return {
		/** Newest first. The primary key is (userId, placeId), so the cursor is the last item's placeId. */
		async list(userId: string, q: { cursor?: string; limit: number }) {
			const rows = await db.favorite.findMany({
				where: { userId, place: { status: 'PUBLISHED' } },
				include: {
					place: { select: { ...placeSummarySelect, community: { select: { slug: true } } } },
				},
				orderBy: [{ createdAt: 'desc' }, { placeId: 'desc' }],
				take: q.limit + 1,
				...(q.cursor && { cursor: { userId_placeId: { userId, placeId: q.cursor } }, skip: 1 }),
			});
			return toPage(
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
