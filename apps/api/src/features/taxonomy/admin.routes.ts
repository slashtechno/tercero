import { deleteCategory, deleteTag } from '@tercero/core';
import { categoryInputSchema, idParam, tagInputSchema } from '@tercero/shared';
import { Hono } from 'hono';
import type { AuthedEnv } from '../../http/context.ts';
import { validate } from '../../http/validate.ts';

/** Mounted at /admin/taxonomy. Deletes are refused while in use (409) — never cascades. */
export const taxonomyAdmin = new Hono<AuthedEnv>()
	.put('/categories', validate('json', categoryInputSchema), async (c) =>
		c.json(await c.get('ctx').repos.taxonomy.upsertCategory(c.req.valid('json'))),
	)
	.delete('/categories/:id', validate('param', idParam), async (c) => {
		await deleteCategory(c.get('ctx'), c.req.valid('param').id);
		return c.body(null, 204);
	})
	.put('/tags', validate('json', tagInputSchema), async (c) =>
		c.json(await c.get('ctx').repos.taxonomy.upsertTag(c.req.valid('json'))),
	)
	.delete('/tags/:id', validate('param', idParam), async (c) => {
		await deleteTag(c.get('ctx'), c.req.valid('param').id);
		return c.body(null, 204);
	});
