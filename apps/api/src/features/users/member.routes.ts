import { deleteAccount } from '@tercero/core';
import { profilePatchSchema } from '@tercero/shared';
import { Hono } from 'hono';
import type { AuthedEnv } from '../../http/context.ts';
import { validate } from '../../http/validate.ts';

/** Mounted at /me */
export const usersMember = new Hono<AuthedEnv>()
	.get('/', async (c) => {
		const principal = c.get('principal');
		const user = await c.get('ctx').repos.users.findById(principal.userId);
		return c.json({ ...user, principal });
	})
	.patch('/', validate('json', profilePatchSchema), async (c) =>
		c.json(
			await c.get('ctx').repos.users.updateProfile(c.get('principal').userId, c.req.valid('json')),
		),
	)
	.delete('/', async (c) => {
		await deleteAccount(c.get('ctx'), c.get('principal').userId);
		return c.json({ ok: true });
	});
