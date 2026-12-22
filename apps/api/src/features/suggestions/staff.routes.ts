import {
	BULK_REVIEW_LIMIT,
	reviewSuggestion,
	reviewSuggestions,
	suggestionChecks,
	suggestionOr404,
} from '@tercero/core';
import {
	idParam,
	idSchema,
	suggestionDecisionSchema,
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
			suggestionDecisionSchema.extend({ ids: z.array(idSchema).min(1).max(BULK_REVIEW_LIMIT) }),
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
		const s = await suggestionOr404(ctx, c.req.valid('param').id);
		const [checks, submitterRecord, change] = await Promise.all([
			suggestionChecks(ctx, s),
			s.submittedById ? ctx.repos.suggestions.recordOf(s.submittedById) : null,
			s.status === 'APPROVED' ? ctx.repos.placeEvents.changeFrom(s.id) : null,
		]);
		return c.json({ ...s, checks, submitterRecord, change: change?.detail ?? null });
	})
	.post(
		'/:id/review',
		validate('param', idParam),
		validate('json', suggestionReviewSchema),
		async (c) => {
			const { decision, note, payload } = c.req.valid('json');
			return c.json(
				await reviewSuggestion(c.get('ctx'), c.req.valid('param').id, {
					decision,
					note,
					payload,
					reviewedById: c.get('principal').userId,
				}),
			);
		},
	);
