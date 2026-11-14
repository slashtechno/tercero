import { deletePlace } from '@tercero/core';
import { idParam } from '@tercero/shared';
import { Hono } from 'hono';
import type { AuthedEnv } from '../../http/context.ts';
import { validate } from '../../http/validate.ts';

/** Mounted at /admin/places. Hard delete is the only admin-only place operation. */
export const placesAdmin = new Hono<AuthedEnv>().delete(
	'/:id',
	validate('param', idParam),
	async (c) => {
		await deletePlace(c.get('ctx'), c.req.valid('param').id);
		return c.body(null, 204);
	},
);
