import { deletePlace } from '@tercero/core';
import { Hono } from 'hono';
import type { AuthedEnv } from '../../http/context.ts';

/** Mounted at /admin/places. Hard delete is the only admin-only place operation. */
export const placesAdmin = new Hono<AuthedEnv>().delete('/:id', async (c) => {
	await deletePlace(c.get('ctx'), c.req.param('id'));
	return c.body(null, 204);
});
