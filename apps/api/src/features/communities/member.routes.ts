import { followCommunity } from '@tercero/core';
import { idSchema } from '@tercero/shared';
import { Hono } from 'hono';
import { z } from 'zod';
import type { AuthedEnv } from '../../http/context.ts';
import { validate } from '../../http/validate.ts';

const params = z.object({ communityId: idSchema });

/** Mounted at /me/communities. Following = "my communities" on the home page; no permissions attached. */
export const communitiesMember = new Hono<AuthedEnv>()
	.put('/:communityId/follow', validate('param', params), async (c) => {
		await followCommunity(
			c.get('ctx'),
			c.req.valid('param').communityId,
			c.get('principal').userId,
		);
		return c.json({ following: true });
	})
	.delete('/:communityId/follow', validate('param', params), async (c) => {
		await c
			.get('ctx')
			.repos.communities.unfollow(c.req.valid('param').communityId, c.get('principal').userId);
		return c.json({ following: false });
	});
