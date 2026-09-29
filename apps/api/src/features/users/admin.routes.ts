import { globalRolePatchSchema } from '@tercero/shared';
import { Hono } from 'hono';
import { z } from 'zod';
import type { AuthedEnv } from '../../http/context.ts';
import { validate } from '../../http/validate.ts';

/** Mounted at /admin/users */
export const usersAdmin = new Hono<AuthedEnv>()
	.get(
		'/',
		validate(
			'query',
			z.object({
				q: z.string().max(80).optional(),
				limit: z.coerce.number().int().min(1).max(100).default(50),
			}),
		),
		async (c) => c.json(await c.get('ctx').repos.users.list(c.req.valid('query'))),
	)
	.patch('/:id/role', validate('json', globalRolePatchSchema), async (c) =>
		c.json(
			await c
				.get('ctx')
				.repos.users.setGlobalRole(c.req.param('id'), c.req.valid('json').globalRole),
		),
	);
