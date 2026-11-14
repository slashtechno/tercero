import {
	BULK_REVIEW_LIMIT,
	DomainError,
	findLikelyDuplicates,
	reviewSuggestion,
	reviewSuggestions,
} from '@tercero/core';
import {
	idParam,
	idSchema,
	suggestionQueueQuerySchema,
	suggestionReviewSchema,
} from '@tercero/shared';
import { Hono } from 'hono';
import { z } from 'zod';
import type { AuthedEnv } from '../../http/context.ts';
import { validate } from '../../http/validate.ts';

/** Mounted at /staff/suggestions. `?communityId=` narrows the queue to one community. */
export const suggestionsStaff = new Hono<AuthedEnv>()
	.get('/', validate('query', suggestionQueueQuerySchema), async (c) =>
		c.json(await c.get('ctx').repos.suggestions.listQueue(c.req.valid('query'))),
	)
	/** Same decision for many; each id succeeds or fails on its own. */
	.post(
		'/review-batch',
		validate(
			'json',
			suggestionReviewSchema.extend({ ids: z.array(idSchema).min(1).max(BULK_REVIEW_LIMIT) }),
		),
		async (c) => {
			const { ids, decision, note } = c.req.valid('json');
			const reviewedById = c.get('principal').userId;
			const results = await reviewSuggestions(c.get('ctx'), ids, { decision, note, reviewedById });
			return c.json({ results });
		},
	)
	.get('/:id', validate('param', idParam), async (c) => {
		const ctx = c.get('ctx');
		const s = await ctx.repos.suggestions.findById(c.req.valid('param').id);
		if (!s) throw new DomainError('NOT_FOUND', 'Suggestion not found');
		const payload = s.payload as { name?: string; location?: { lat: number; lng: number } };
		const duplicates =
			s.type === 'NEW_PLACE' && payload.name && payload.location
				? await findLikelyDuplicates(ctx, s.communityId, {
						name: payload.name,
						location: payload.location,
					})
				: [];
		return c.json({ ...s, duplicates });
	})
	.post(
		'/:id/review',
		validate('param', idParam),
		validate('json', suggestionReviewSchema),
		async (c) => {
			const { decision, note } = c.req.valid('json');
			return c.json(
				await reviewSuggestion(c.get('ctx'), c.req.valid('param').id, {
					decision,
					note,
					reviewedById: c.get('principal').userId,
				}),
			);
		},
	);
