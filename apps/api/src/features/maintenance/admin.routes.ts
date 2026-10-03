import { findOrphanedAccounts, findPhotosMissingFiles } from '@tercero/core';
import { paginationSchema } from '@tercero/shared';
import { Hono } from 'hono';
import type { AuthedEnv } from '../../http/context.ts';
import { validate } from '../../http/validate.ts';

/**
 * Mounted at /admin/maintenance. Read-only checks; what they find is deleted one record at a time through the
 * normal delete routes (DELETE /admin/users/:id, DELETE /staff/images/:id).
 */
export const maintenanceAdmin = new Hono<AuthedEnv>()
	.get('/accounts', validate('query', paginationSchema), async (c) =>
		c.json(await findOrphanedAccounts(c.get('ctx'), c.req.valid('query'))),
	)
	.get('/photos', validate('query', paginationSchema), async (c) =>
		c.json(await findPhotosMissingFiles(c.get('ctx'), c.req.valid('query'))),
	);
