import type { Db } from '../client.ts';

export function checkInsRepo(db: Db) {
	return {
		create(userId: string, placeId: string) {
			return db.checkIn.create({ data: { userId, placeId } });
		},
		latestFor(userId: string, placeId: string) {
			return db.checkIn.findFirst({
				where: { userId, placeId },
				orderBy: { createdAt: 'desc' },
			});
		},
		countSince(placeId: string, since: Date) {
			return db.checkIn.count({ where: { placeId, createdAt: { gte: since } } });
		},
	};
}
