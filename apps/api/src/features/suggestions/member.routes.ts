import { submitSuggestion, withdrawSuggestion } from '@tercero/core';
import { idParam, suggestionInputSchema } from '@tercero/shared';
import { Hono } from 'hono';
import type { AuthedEnv } from '../../http/context.ts';
import { validate } from '../../http/validate.ts';

/** Mounted at /me/suggestions */
export const suggestionsMember = new Hono<AuthedEnv>()
	.post('/', validate('json', suggestionInputSchema), async (c) => {
		const userId = c.get('principal').userId;
		return c.json(await submitSuggestion(c.get('ctx'), c.req.valid('json'), userId), 201);
	})
	.post('/:id/withdraw', validate('param', idParam), async (c) => {
		return c.json(
			await withdrawSuggestion(c.get('ctx'), c.req.valid('param').id, c.get('principal').userId),
		);
	});
