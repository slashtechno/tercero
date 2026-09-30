import type { Db } from '../client.ts';
import type { Prisma } from '../generated/client.ts';
import { dateKey, keyset, toPage } from './pagination.ts';

export function notificationsRepo(db: Db) {
	return {
		create(userId: string, kind: string, payload: Prisma.InputJsonValue) {
			return db.notification.create({ data: { userId, kind, payload } });
		},
		async listForUser(userId: string, q: { cursor?: string; limit: number }) {
			const rows = await db.notification.findMany({
				where: {
					userId,
					AND: keyset<Prisma.NotificationWhereInput>(q.cursor, {
						field: 'createdAt',
						dir: 'desc',
						date: true,
					}),
				},
				orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
				take: q.limit + 1,
			});
			return toPage(rows, q.limit, (n) => dateKey(n.createdAt));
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
