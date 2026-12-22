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
		/** What an approved suggestion changed on its place, with the values from before. Null for a new place. */
		changeFrom(suggestionId: string) {
			return db.placeEvent.findFirst({
				where: { suggestionId, kind: 'UPDATED' },
				select: { detail: true },
			});
		},
		/** Edits to a place's details after `since`, newest first. */
		updatesSince(placeId: string, since: Date) {
			return db.placeEvent.findMany({
				where: { placeId, kind: 'UPDATED', createdAt: { gt: since } },
				orderBy: { createdAt: 'desc' },
				select: { createdAt: true, detail: true },
			});
		},
		/**
		 * Every change to places, newest first, whoever made it: staff directly, or a member through an approved suggestion
		 * (then `suggestion` says who sent it, and `actor` who approved it). Each filter narrows the list.
		 */
		async list(q: {
			communityId?: string;
			placeId?: string;
			actorId?: string;
			kind?: PlaceEventKind;
			cursor?: string;
			limit: number;
		}) {
			const rows = await db.placeEvent.findMany({
				...createdAtWindow<Prisma.PlaceEventWhereInput>(q, 'desc', {
					...(q.placeId && { placeId: q.placeId }),
					...(q.actorId && { actorId: q.actorId }),
					...(q.kind && { kind: q.kind }),
					...(q.communityId && { place: { communityId: q.communityId } }),
				}),
				select: {
					id: true,
					kind: true,
					detail: true,
					createdAt: true,
					actor: person,
					suggestion: { select: { id: true, type: true, note: true, submittedBy: person } },
					place: { select: { id: true, name: true, community: { select: { name: true } } } },
				},
			});
			return toDatePage(rows, q.limit);
		},
		/** What one person changed directly, newest first: not by approving a suggestion, their own or someone else's. */
		async listDirect(actorId: string, q: { cursor?: string; limit: number }) {
			const rows = await db.placeEvent.findMany({
				...createdAtWindow<Prisma.PlaceEventWhereInput>(q, 'desc', { actorId, suggestionId: null }),
				select: {
					id: true,
					kind: true,
					detail: true,
					createdAt: true,
					place: {
						select: { name: true, slug: true, community: { select: { slug: true, name: true } } },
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
					actor: credit,
					suggestion: { select: { submittedBy: credit } },
				},
			});
			return toDatePage(rows, q.limit);
		},
	};
}
