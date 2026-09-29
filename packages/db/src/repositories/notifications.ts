import type { Db } from '../client.ts';
import type { Prisma } from '../generated/client.ts';

export function notificationsRepo(db: Db) {
	return {
		create(userId: string, kind: string, payload: Prisma.InputJsonValue) {
			return db.notification.create({ data: { userId, kind, payload } });
		},
		listForUser(userId: string) {
			return db.notification.findMany({
				where: { userId },
				orderBy: { createdAt: 'desc' },
				take: 50,
			});
		},
		countUnread(userId: string) {
			return db.notification.count({ where: { userId, readAt: null } });
		},
		/** Scoped by userId so a user can only mark their own rows. */
		markRead(userId: string, ids?: string[]) {
			return db.notification.updateMany({
				where: { userId, readAt: null, ...(ids && { id: { in: ids } }) },
				data: { readAt: new Date() },
			});
		},
	};
}
