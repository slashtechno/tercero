import { communityInputSchema, membershipInputSchema } from '@tercero/shared';
import { Hono } from 'hono';
import { z } from 'zod';
import type { AuthedEnv } from '../../http/context.ts';
import { param } from '../../http/params.ts';
import { validate } from '../../http/validate.ts';
import { requireCan } from '../../middleware/authz.ts';

/** Mounted at /staff/communities/:communityId (community admins). */
export const communitiesStaff = new Hono<AuthedEnv>()
	.patch(
		'/',
		requireCan('community:edit'),
		validate('json', communityInputSchema.partial()),
		async (c) =>
			c.json(
				await c.get('ctx').repos.communities.update(param(c, 'communityId'), c.req.valid('json')),
			),
	)
	.get('/members', requireCan('community:members'), async (c) =>
		c.json(await c.get('ctx').repos.communities.listMembers(param(c, 'communityId'))),
	)
	// Minimal user lookup for adding members: name/email match, few fields, small page.
	.get(
		'/members/search',
		requireCan('community:members'),
		validate('query', z.object({ q: z.string().trim().min(2).max(80) })),
		async (c) => {
			const users = await c.get('ctx').repos.users.list({ q: c.req.valid('query').q, limit: 10 });
			return c.json(users.map((u) => ({ id: u.id, displayName: u.displayName, email: u.email })));
		},
	)
	.put(
		'/members',
		requireCan('community:members'),
		validate('json', membershipInputSchema),
		async (c) => {
			const { userId, role } = c.req.valid('json');
			return c.json(
				await c
					.get('ctx')
					.repos.communities.upsertMembership(param(c, 'communityId'), userId, role),
			);
		},
	)
	.delete(
		'/members/:userId',
		requireCan('community:members'),
		validate('param', z.object({ communityId: z.string(), userId: z.string().uuid() })),
		async (c) => {
			await c
				.get('ctx')
				.repos.communities.removeMembership(param(c, 'communityId'), c.req.valid('param').userId);
			return c.body(null, 204);
		},
	);
