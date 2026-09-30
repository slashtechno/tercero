import { communityInputSchema, communityPatchSchema } from '@tercero/shared';
import { Hono } from 'hono';
import { HTTPException } from 'hono/http-exception';
import type { AuthedEnv } from '../../http/context.ts';
import { validate } from '../../http/validate.ts';

/** Mounted at /admin/communities */
export const communitiesAdmin = new Hono<AuthedEnv>()
	.post('/', validate('json', communityInputSchema), async (c) =>
		c.json(await c.get('ctx').repos.communities.create(c.req.valid('json')), 201),
	)
	.patch('/:id', validate('json', communityPatchSchema), async (c) =>
		c.json(await c.get('ctx').repos.communities.update(c.req.param('id'), c.req.valid('json'))),
	)
	.delete('/:id', async (c) => {
		const repos = c.get('ctx').repos;
		const count = await repos.communities.countPlaces(c.req.param('id'));
		if (count > 0)
			throw new HTTPException(409, {
				message: `Community still has ${count} places; archive or move them first`,
			});
		await repos.communities.delete(c.req.param('id'));
		return c.body(null, 204);
	});
