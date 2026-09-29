import { submitSuggestion, withdrawSuggestion } from '@tercero/core';
import { suggestionInputSchema } from '@tercero/shared';
import { Hono } from 'hono';
import { HTTPException } from 'hono/http-exception';
import type { AuthedEnv } from '../../http/context.ts';
import { validate } from '../../http/validate.ts';
import { assertCan } from '../../middleware/authz.ts';

/** Mounted at /me/suggestions */
export const suggestionsMember = new Hono<AuthedEnv>()
	.get('/', async (c) =>
		c.json(await c.get('ctx').repos.suggestions.listForUser(c.get('principal').userId)),
	)
	.post('/', validate('json', suggestionInputSchema), async (c) => {
		const principal = c.get('principal');
		assertCan(principal, 'suggestion:create');
		return c.json(await submitSuggestion(c.get('ctx'), c.req.valid('json'), principal.userId), 201);
	})
	.post('/:id/withdraw', async (c) => {
		const ctx = c.get('ctx');
		const s = await ctx.repos.suggestions.findById(c.req.param('id'));
		if (!s) throw new HTTPException(404, { message: 'Suggestion not found' });
		assertCan(c.get('principal'), 'suggestion:withdraw', {
			ownerId: s.submittedById ?? undefined,
			isPending: s.status === 'PENDING',
		});
		return c.json(await withdrawSuggestion(ctx, s.id));
	});
