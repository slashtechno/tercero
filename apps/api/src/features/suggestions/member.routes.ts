import { submitSuggestion, withdrawSuggestion } from '@tercero/core';
import { paginationSchema, suggestionInputSchema } from '@tercero/shared';
import { Hono } from 'hono';
import { HTTPException } from 'hono/http-exception';
import type { AuthedEnv } from '../../http/context.ts';
import { validate } from '../../http/validate.ts';

/** Mounted at /me/suggestions */
export const suggestionsMember = new Hono<AuthedEnv>()
	.get('/', validate('query', paginationSchema), async (c) =>
		c.json(
			await c
				.get('ctx')
				.repos.suggestions.listForUser(c.get('principal').userId, c.req.valid('query')),
		),
	)
	.post('/', validate('json', suggestionInputSchema), async (c) => {
		const userId = c.get('principal').userId;
		return c.json(await submitSuggestion(c.get('ctx'), c.req.valid('json'), userId), 201);
	})
	.post('/:id/withdraw', async (c) => {
		const ctx = c.get('ctx');
		const s = await ctx.repos.suggestions.findById(c.req.param('id'));
		if (!s) throw new HTTPException(404, { message: 'Suggestion not found' });
		// Withdraw is the submitter's own action (moderators reject instead).
		if (s.submittedById !== c.get('principal').userId)
			throw new HTTPException(403, { message: 'Not allowed' });
		return c.json(await withdrawSuggestion(ctx, s.id));
	});
