import { createCommunity, deleteCommunity, updateCommunity } from '@tercero/core';
import {
	cityRequestSchema,
	communityInputSchema,
	communityPatchSchema,
	idParam,
} from '@tercero/shared';
import { Hono } from 'hono';
import type { AuthedEnv } from '../../http/context.ts';
import { validate } from '../../http/validate.ts';

/** Mounted at /admin/communities */
export const communitiesAdmin = new Hono<AuthedEnv>()
	.get('/', async (c) => c.json(await c.get('ctx').repos.communities.listForAdmin()))
	.post('/', validate('json', communityInputSchema), async (c) =>
		c.json(await createCommunity(c.get('ctx'), c.req.valid('json')), 201),
	)
	// The cities people asked for. A city has no id until it is added, so its name and point stand for it.
	.get('/requests', async (c) => c.json(await c.get('ctx').repos.cityRequests.byCity()))
	.delete('/requests', validate('query', cityRequestSchema), async (c) => {
		await c.get('ctx').repos.cityRequests.deleteCity(c.req.valid('query'));
		return c.body(null, 204);
	})
	.patch('/:id', validate('param', idParam), validate('json', communityPatchSchema), async (c) =>
		c.json(await updateCommunity(c.get('ctx'), c.req.valid('param').id, c.req.valid('json'))),
	)
	.delete('/:id', validate('param', idParam), async (c) => {
		await deleteCommunity(c.get('ctx'), c.req.valid('param').id);
		return c.body(null, 204);
	});
