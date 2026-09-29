import type { SuggestionStatus, SuggestionType } from '@tercero/shared';
import type { Db } from '../client.ts';
import type { Prisma } from '../generated/client.ts';
import { cursorArgs, toPage } from './pagination.ts';

export const suggestionInclude = {
	community: { select: { id: true, slug: true, name: true } },
	submittedBy: { select: { id: true, displayName: true, trustScore: true } },
	reviewedBy: { select: { id: true, displayName: true } },
	place: { select: { id: true, name: true, slug: true } },
	triage: true,
} satisfies Prisma.SuggestionInclude;

export function suggestionsRepo(db: Db) {
	return {
		create(data: {
			communityId: string;
			placeId: string | null;
			type: SuggestionType;
			payload: Prisma.InputJsonValue;
			note: string;
			submittedById: string;
		}) {
			return db.suggestion.create({ data, include: suggestionInclude });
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
				where: { status: q.status, ...(q.communityId && { communityId: q.communityId }) },
				include: suggestionInclude,
				orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
				...cursorArgs(q.cursor, q.limit),
			});
			return toPage(rows, q.limit);
		},
		listForUser(userId: string) {
			return db.suggestion.findMany({
				where: { submittedById: userId },
				include: suggestionInclude,
				orderBy: { createdAt: 'desc' },
				take: 100,
			});
		},
		listUntriaged(limit: number) {
			return db.suggestion.findMany({
				where: { status: 'PENDING', triage: null },
				include: suggestionInclude,
				orderBy: { createdAt: 'asc' },
				take: limit,
			});
		},
		review(
			id: string,
			data: {
				status: SuggestionStatus;
				reviewedById: string | null;
				reviewNote: string;
				placeId?: string;
			},
		) {
			return db.suggestion.update({
				where: { id },
				data: { ...data, reviewedAt: new Date() },
				include: suggestionInclude,
			});
		},
		withdraw(id: string) {
			return db.suggestion.update({ where: { id }, data: { status: 'WITHDRAWN' } });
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
