import { listContributions } from '@tercero/core';
import { paginationSchema } from '@tercero/shared';
import { Hono } from 'hono';
import type { AuthedEnv } from '../../http/context.ts';
import { validate } from '../../http/validate.ts';

/** Mounted at /me/contributions */
export const contributionsMember = new Hono<AuthedEnv>().get(
	'/',
	validate('query', paginationSchema),
	async (c) =>
		c.json(await listContributions(c.get('ctx'), c.get('principal').userId, c.req.valid('query'))),
);
