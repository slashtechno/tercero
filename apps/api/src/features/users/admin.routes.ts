import { deleteAccount, setUserRole, userDetail } from '@tercero/core';
import { idParam, paginationSchema, rolePatchSchema } from '@tercero/shared';
import { Hono } from 'hono';
import { z } from 'zod';
import type { AuthedEnv } from '../../http/context.ts';
import { validate } from '../../http/validate.ts';

/** Mounted at /admin/users */
export const usersAdmin = new Hono<AuthedEnv>()
	.get(
		'/',
		validate('query', paginationSchema.extend({ q: z.string().max(80).optional() })),
		async (c) => c.json(await c.get('ctx').repos.users.list(c.req.valid('query'))),
	)
	.get('/:id', validate('param', idParam), async (c) =>
		c.json(await userDetail(c.get('ctx'), c.req.valid('param').id)),
	)
	.patch('/:id/role', validate('param', idParam), validate('json', rolePatchSchema), async (c) =>
		c.json(await setUserRole(c.get('ctx'), c.req.valid('param').id, c.req.valid('json').role)),
	)
	.delete('/:id', validate('param', idParam), async (c) => {
		await deleteAccount(c.get('ctx'), c.req.valid('param').id);
		return c.body(null, 204);
	});
