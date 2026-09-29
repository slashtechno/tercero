import { Hono } from 'hono';
import { HTTPException } from 'hono/http-exception';
import type { AppEnv } from '../../http/context.ts';

export const communitiesPublic = new Hono<AppEnv>()
	.get('/', async (c) => c.json(await c.get('ctx').repos.communities.list()))
	.get('/:slug', async (c) => {
		const community = await c.get('ctx').repos.communities.findBySlug(c.req.param('slug'));
		if (!community) throw new HTTPException(404, { message: 'Community not found' });
		return c.json(community);
	});
