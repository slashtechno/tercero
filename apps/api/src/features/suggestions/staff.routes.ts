import { findLikelyDuplicates, reviewSuggestion } from '@tercero/core';
import { suggestionQueueQuerySchema, suggestionReviewSchema } from '@tercero/shared';
import { Hono } from 'hono';
import { HTTPException } from 'hono/http-exception';
import type { AuthedEnv } from '../../http/context.ts';
import { param } from '../../http/params.ts';
import { validate } from '../../http/validate.ts';
import { requireCan } from '../../middleware/authz.ts';

async function inCommunity(
	c: { get(k: 'ctx'): AuthedEnv['Variables']['ctx'] },
	id: string,
	communityId: string,
) {
	const s = await c.get('ctx').repos.suggestions.findById(id);
	if (!s || s.communityId !== communityId)
		throw new HTTPException(404, { message: 'Suggestion not found' });
	return s;
}

/** Mounted at /staff/communities/:communityId/suggestions */
export const suggestionsStaff = new Hono<AuthedEnv>()
	.use(requireCan('suggestion:review'))
	.get('/', validate('query', suggestionQueueQuerySchema), async (c) =>
		c.json(
			await c
				.get('ctx')
				.repos.suggestions.listForCommunity(param(c, 'communityId'), c.req.valid('query')),
		),
	)
	.get('/:id', async (c) => {
		const ctx = c.get('ctx');
		const s = await inCommunity(c, c.req.param('id'), param(c, 'communityId'));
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
	.post('/:id/review', validate('json', suggestionReviewSchema), async (c) => {
		const s = await inCommunity(c, c.req.param('id'), param(c, 'communityId'));
		const { decision, note } = c.req.valid('json');
		return c.json(
			await reviewSuggestion(c.get('ctx'), s.id, {
				decision,
				note,
				reviewedById: c.get('principal').userId,
			}),
		);
	});
