import { requestCity } from '@tercero/core';
import { cityRequestSchema } from '@tercero/shared';
import { Hono } from 'hono';
import type { AuthedEnv } from '../../http/context.ts';
import { validate } from '../../http/validate.ts';

/** Mounted at /me/city-requests */
export const cityRequestsMember = new Hono<AuthedEnv>().post(
	'/',
	validate('json', cityRequestSchema),
	async (c) => {
		await requestCity(c.get('ctx'), c.get('principal').userId, c.req.valid('json'));
		return c.json({ requested: true }, 201);
	},
);
