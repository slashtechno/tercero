import { communityBySlugOr404, filterOptions } from '@tercero/core';
import { Hono } from 'hono';
import type { AppEnv } from '../../http/context.ts';

export const communitiesPublic = new Hono<AppEnv>()
	.get('/', async (c) => c.json(await c.get('ctx').repos.communities.list()))
	.get('/:slug', async (c) => c.json(await communityBySlugOr404(c.get('ctx'), c.req.param('slug'))))
	.get('/:slug/filters', async (c) => {
		const ctx = c.get('ctx');
		const community = await communityBySlugOr404(ctx, c.req.param('slug'));
		return c.json(await filterOptions(ctx, community.id));
	});
