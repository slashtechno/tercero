import type { Db } from '../client.ts';
import type { PlaceEventKind, Prisma } from '../generated/client.ts';
import { createdAtWindow, toDatePage } from './pagination.ts';

/** Public name + the two reasons not to show it (account deleted, member opted out of public credit). */
const credit = {
	select: { id: true, displayName: true, deletedAt: true, publicCredit: true },
} as const;

export function placeEventsRepo(db: Db) {
	return {
		create(data: {
			placeId: string;
			kind: PlaceEventKind;
			detail: Prisma.InputJsonValue;
			actorId: string | null;
			suggestionId: string | null;
		}) {
			return db.placeEvent.create({ data });
		},
		/** Staff history: newest first, with the suggestion (payload = the diff) when there is one. */
		async listForPlace(placeId: string, q: { cursor?: string; limit: number }) {
			const rows = await db.placeEvent.findMany({
				...createdAtWindow<Prisma.PlaceEventWhereInput>(q, 'desc', { placeId }),
				include: {
					actor: credit,
					suggestion: {
						select: { id: true, type: true, payload: true, note: true, submittedBy: credit },
					},
				},
			});
			return toDatePage(rows, q.limit);
		},
		/** Public activity feed: additions and updates to published places, newest first. */
		async listForCommunity(communityId: string, q: { cursor?: string; limit: number }) {
			const rows = await db.placeEvent.findMany({
				...createdAtWindow<Prisma.PlaceEventWhereInput>(q, 'desc', {
					kind: { in: ['CREATED', 'UPDATED'] },
					place: { communityId, status: 'PUBLISHED' },
				}),
				select: {
					id: true,
					kind: true,
					createdAt: true,
					place: { select: { name: true, slug: true, category: { select: { icon: true } } } },
					suggestion: { select: { submittedBy: credit } },
				},
			});
			return toDatePage(rows, q.limit);
		},
	};
}
