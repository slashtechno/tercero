import type { SuggestionStatus, SuggestionType } from '@tercero/shared';
import type { Db } from '../client.ts';
import type { Prisma } from '../generated/client.ts';
import { dateKey, keyset, toPage } from './pagination.ts';

/** What a member sees of their own suggestions: no triage verdict (staff-only). */
const memberInclude = {
	community: { select: { id: true, slug: true, name: true } },
	reviewedBy: { select: { id: true, displayName: true } },
	place: { select: { id: true, name: true, slug: true } },
} satisfies Prisma.SuggestionInclude;

export const suggestionInclude = {
	...memberInclude,
	submittedBy: { select: { id: true, displayName: true, trustScore: true } },
	triage: true,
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
		/** Moderation queue; `communityId` narrows it to one community (a filter, not a permission). */
		async listQueue(q: {
			communityId?: string;
			status: SuggestionStatus;
			cursor?: string;
			limit: number;
		}) {
			const rows = await db.suggestion.findMany({
				where: {
					status: q.status,
					...(q.communityId && { communityId: q.communityId }),
					AND: keyset<Prisma.SuggestionWhereInput>(q.cursor, {
						field: 'createdAt',
						dir: 'asc',
						date: true,
					}),
				},
				include: suggestionInclude,
				orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
				take: q.limit + 1,
			});
			return toPage(rows, q.limit, (s) => dateKey(s.createdAt));
		},
		/** Quota check: a member's suggestions still waiting for review. */
		countPending(userId: string) {
			return db.suggestion.count({ where: { submittedById: userId, status: 'PENDING' } });
		},
		async listForUser(userId: string, q: { cursor?: string; limit: number }) {
			const rows = await db.suggestion.findMany({
				where: {
					submittedById: userId,
					AND: keyset<Prisma.SuggestionWhereInput>(q.cursor, {
						field: 'createdAt',
						dir: 'desc',
						date: true,
					}),
				},
				include: memberInclude,
				orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
				take: q.limit + 1,
			});
			return toPage(rows, q.limit, (s) => dateKey(s.createdAt));
		},
		listUntriaged(limit: number) {
			return db.suggestion.findMany({
				where: { status: 'PENDING', triage: null },
				include: suggestionInclude,
				orderBy: { createdAt: 'asc' },
				take: limit,
			});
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
		setPlace(id: string, placeId: string) {
			return db.suggestion.update({ where: { id }, data: { placeId } });
		},
		/** Conditional like claimForReview: false when it was no longer pending. */
		async withdraw(id: string) {
			const { count } = await db.suggestion.updateMany({
				where: { id, status: 'PENDING' },
				data: { status: 'WITHDRAWN' },
			});
			return count === 1;
		},
		upsertTriage(
			suggestionId: string,
			data: {
				provider: string;
				model: string;
				verdict: Prisma.InputJsonValue;
				recommendation: 'APPROVE' | 'REJECT' | 'REVIEW';
				confidence: number;
				autoApplied: boolean;
			},
		) {
			return db.triageResult.upsert({
				where: { suggestionId },
				create: { suggestionId, ...data },
				update: { ...data, ranAt: new Date() },
			});
		},
		/** Human decisions paired with triage verdicts → training labels. */
		listReviewedWithTriage(since: Date) {
			return db.suggestion.findMany({
				where: {
					status: { in: ['APPROVED', 'REJECTED'] },
					reviewedAt: { gte: since },
					triage: { isNot: null },
				},
				include: { triage: true },
			});
		},
	};
}
