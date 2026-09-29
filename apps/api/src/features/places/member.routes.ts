import { checkIn } from '@tercero/core';
import { placeIdParam } from '@tercero/shared';
import { Hono } from 'hono';
import type { AuthedEnv } from '../../http/context.ts';
import { validate } from '../../http/validate.ts';

/** Mounted at /me/places */
export const placesMember = new Hono<AuthedEnv>().post(
	'/:placeId/check-ins',
	validate('param', placeIdParam),
	async (c) => {
		const userId = c.get('principal').userId;
		return c.json(await checkIn(c.get('ctx'), userId, c.req.valid('param').placeId), 201);
	},
);
