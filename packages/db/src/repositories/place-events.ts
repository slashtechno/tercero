import type { Db } from '../client.ts';
import type { PlaceEventKind, Prisma } from '../generated/client.ts';
import { createdAtWindow, toDatePage } from './pagination.ts';
import { person } from './person.ts';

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
		/** Staff history: newest first, with the suggestion it came from when there is one. */
		async listForPlace(placeId: string, q: { cursor?: string; limit: number }) {
			const rows = await db.placeEvent.findMany({
				...createdAtWindow<Prisma.PlaceEventWhereInput>(q, 'desc', { placeId }),
				include: {
					actor: person,
					suggestion: { select: { id: true, type: true, note: true, submittedBy: person } },
				},
			});
			return toDatePage(rows, q.limit);
		},
		/** What an approved suggestion changed on its place, with the values from before. Null for a new place. */
		changeFrom(suggestionId: string) {
			return db.placeEvent.findFirst({
				where: { suggestionId, kind: 'UPDATED' },
				select: { detail: true },
			});
		},
		/** The last time a place's details changed. */
		latestUpdate(placeId: string) {
			return db.placeEvent.findFirst({
				where: { placeId, kind: 'UPDATED' },
				orderBy: { createdAt: 'desc' },
				select: { createdAt: true },
			});
		},
		/** Staff view of what happened to places, newest first: everywhere, in one community, or by one person. */
		async list(q: { communityId?: string; actorId?: string; cursor?: string; limit: number }) {
			const rows = await db.placeEvent.findMany({
				...createdAtWindow<Prisma.PlaceEventWhereInput>(q, 'desc', {
					...(q.actorId && { actorId: q.actorId }),
					...(q.communityId && { place: { communityId: q.communityId } }),
				}),
				select: {
					id: true,
					kind: true,
					detail: true,
					createdAt: true,
					actor: person,
					place: { select: { id: true, name: true, community: { select: { name: true } } } },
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
