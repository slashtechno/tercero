import {
	deleteOrphanedFile,
	findOrphanedAccounts,
	findOrphanedFiles,
	findPhotosMissingFiles,
} from '@tercero/core';
import { paginationSchema } from '@tercero/shared';
import { Hono } from 'hono';
import { z } from 'zod';
import type { AuthedEnv } from '../../http/context.ts';
import { validate } from '../../http/validate.ts';

/**
 * Mounted at /admin/maintenance. Read-only checks; what they find is deleted one record at a time through the
 * normal delete routes (DELETE /admin/users/:id, DELETE /staff/images/:id; files: DELETE /admin/maintenance/files).
 */
// A storage cursor is the provider's own token, not one of our keyset cursors.
const fileScanQuery = z.object({
	cursor: z.string().max(2000).optional(),
	limit: z.coerce.number().int().min(1).max(100).default(50),
});

export const maintenanceAdmin = new Hono<AuthedEnv>()
	.get('/accounts', validate('query', paginationSchema), async (c) =>
		c.json(await findOrphanedAccounts(c.get('ctx'), c.req.valid('query'))),
	)
	.get('/photos', validate('query', paginationSchema), async (c) =>
		c.json(await findPhotosMissingFiles(c.get('ctx'), c.req.valid('query'))),
	)
	.get('/files', validate('query', fileScanQuery), async (c) =>
		c.json(await findOrphanedFiles(c.get('ctx'), c.req.valid('query'))),
	)
	.delete('/files', validate('json', z.object({ key: z.string().min(1).max(500) })), async (c) => {
		await deleteOrphanedFile(c.get('ctx'), c.req.valid('json').key);
		return c.json({ ok: true });
	});
