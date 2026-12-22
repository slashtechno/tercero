import type { SuggestionStatus, SuggestionType } from '@tercero/shared';
import type { Db } from '../client.ts';
import type { Prisma } from '../generated/client.ts';
import { createdAtWindow, toDatePage } from './pagination.ts';
import { person } from './person.ts';

/** What a member sees of their own suggestions. */
const memberInclude = {
	community: { select: { id: true, slug: true, name: true } },
	reviewedBy: person,
	place: { select: { id: true, name: true, slug: true } },
} satisfies Prisma.SuggestionInclude;

export const suggestionInclude = {
	...memberInclude,
	/** The centre and time zone let a moderator open the suggestion in the place form. */
	community: { select: { id: true, slug: true, name: true, lat: true, lng: true, timezone: true } },
	submittedBy: person,
} satisfies Prisma.SuggestionInclude;

export function suggestionsRepo(db: Db) {
	return {
		async create(data: {
			communityId: string;
			placeId: string | null;
			type: SuggestionType;
			payload: Prisma.InputJsonValue;
			note: string;
			submittedById: string;
		}) {
			const { id } = await db.suggestion.create({ data, select: { id: true } });
			return db.suggestion.findUniqueOrThrow({ where: { id }, include: memberInclude });
		},
		findById(id: string) {
			return db.suggestion.findUnique({ where: { id }, include: suggestionInclude });
		},
		/**
		 * Suggestions for staff. Waiting ones come oldest first (a queue), everything else newest first (a record). The
		 * ids narrow the list to one community, place, submitter or reviewer (filters, not permissions).
		 */
		async listQueue(q: {
			communityId?: string;
			placeId?: string;
			submittedById?: string;
			reviewedById?: string;
			status: SuggestionStatus | 'ALL';
			cursor?: string;
			limit: number;
		}) {
			const rows = await db.suggestion.findMany({
				...createdAtWindow<Prisma.SuggestionWhereInput>(
					q,
					q.status === 'PENDING' ? 'asc' : 'desc',
					{
						...(q.status !== 'ALL' && { status: q.status }),
						...(q.communityId && { communityId: q.communityId }),
						...(q.placeId && { placeId: q.placeId }),
						...(q.submittedById && { submittedById: q.submittedById }),
						...(q.reviewedById && { reviewedById: q.reviewedById }),
					},
				),
				include: suggestionInclude,
			});
			return toDatePage(rows, q.limit);
		},
		/** Quota check: a member's suggestions still waiting for review. */
		countPending(userId: string) {
			return db.suggestion.count({ where: { submittedById: userId, status: 'PENDING' } });
		},
		async listForUser(userId: string, q: { cursor?: string; limit: number }) {
			const rows = await db.suggestion.findMany({
				...createdAtWindow<Prisma.SuggestionWhereInput>(q, 'desc', { submittedById: userId }),
				include: memberInclude,
			});
			return toDatePage(rows, q.limit);
		},
		/**
		 * Moves a PENDING suggestion to its decision in one conditional write. Returns false when it was no longer
		 * pending (already reviewed, withdrawn, or a concurrent review won), so it is applied at most once.
		 */
		async claimForReview(
			id: string,
			data: { status: 'APPROVED' | 'REJECTED'; reviewedById: string | null; reviewNote: string },
		) {
			const { count } = await db.suggestion.updateMany({
				where: { id, status: 'PENDING' },
				data: { ...data, reviewedAt: new Date() },
			});
			return count === 1;
		},
		/** Undoes claimForReview when applying the suggestion failed, so it can be reviewed again. */
		unclaim(id: string) {
			return db.suggestion.update({
				where: { id },
				data: { status: 'PENDING', reviewedById: null, reviewNote: '', reviewedAt: null },
			});
		},
		/** After an approval: the place it created or changed, and the moderator's version when they corrected it. */
		recordApplied(
			id: string,
			data: { placeId: string | null; appliedPayload?: Prisma.InputJsonValue },
		) {
			return db.suggestion.update({ where: { id }, data });
		},
		/** Conditional like claimForReview: false when it was no longer pending. */
		async withdraw(id: string) {
			const { count } = await db.suggestion.updateMany({
				where: { id, status: 'PENDING' },
				data: { status: 'WITHDRAWN' },
			});
			return count === 1;
		},
		/** How a member's suggestions were decided so far. */
		async recordOf(submittedById: string) {
			const rows = await db.suggestion.groupBy({
				by: ['status'],
				where: { submittedById, status: { in: ['APPROVED', 'REJECTED'] } },
				_count: true,
			});
			const count = (status: SuggestionStatus) =>
				rows.find((r) => r.status === status)?._count ?? 0;
			return { approved: count('APPROVED'), rejected: count('REJECTED') };
		},
		/** Other waiting suggestions of one type: for one place, or for new places in one community. Oldest first. */
		listOtherPending(q: {
			id: string;
			type: SuggestionType;
			communityId: string;
			placeId: string | null;
		}) {
			return db.suggestion.findMany({
				where: {
					id: { not: q.id },
					status: 'PENDING',
					type: q.type,
					communityId: q.communityId,
					placeId: q.placeId,
				},
				select: { id: true, payload: true },
				orderBy: { createdAt: 'asc' },
				take: 200,
			});
		},
	};
}
