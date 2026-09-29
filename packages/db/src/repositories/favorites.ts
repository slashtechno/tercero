import type { Db } from '../client.ts';
import { placeSummarySelect } from './places.ts';

export function favoritesRepo(db: Db) {
	return {
		list(userId: string) {
			return db.favorite.findMany({
				where: { userId, place: { status: 'PUBLISHED' } },
				include: {
					place: { select: { ...placeSummarySelect, community: { select: { slug: true } } } },
				},
				orderBy: { createdAt: 'desc' },
			});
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
		idsForUser(userId: string) {
			return db.favorite
				.findMany({ where: { userId }, select: { placeId: true } })
				.then((r) => r.map((f) => f.placeId));
		},
	};
}
