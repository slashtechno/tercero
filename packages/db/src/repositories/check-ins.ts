import type { Db } from '../client.ts';
import type { Prisma } from '../generated/client.ts';
import { createdAtWindow, toDatePage } from './pagination.ts';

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
		/** What one person confirmed, newest first (admin user page). */
		async listForUser(userId: string, q: { cursor?: string; limit: number }) {
			const rows = await db.checkIn.findMany({
				...createdAtWindow<Prisma.CheckInWhereInput>(q, 'desc', { userId }),
				select: { id: true, createdAt: true, place: { select: { id: true, name: true } } },
			});
			return toDatePage(rows, q.limit);
		},
		/** The last time anyone confirmed a place. */
		latestAt(placeId: string) {
			return db.checkIn.findFirst({
				where: { placeId },
				orderBy: { createdAt: 'desc' },
				select: { createdAt: true },
			});
		},
		countSince(placeId: string, since: Date) {
			return db.checkIn.count({ where: { placeId, createdAt: { gte: since } } });
		},
	};
}
