import { deleteAccount, setUserRole } from '@tercero/core';
import { paginationSchema, rolePatchSchema } from '@tercero/shared';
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
	.patch('/:id/role', validate('json', rolePatchSchema), async (c) =>
		c.json(await setUserRole(c.get('ctx'), c.req.param('id'), c.req.valid('json').role)),
	)
	.delete('/:id', async (c) => {
		await deleteAccount(c.get('ctx'), c.req.param('id'));
		return c.json({ ok: true });
	});
