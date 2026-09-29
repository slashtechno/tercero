import { iconNames, slugSchema } from '@tercero/shared';
import { Hono } from 'hono';
import { HTTPException } from 'hono/http-exception';
import { z } from 'zod';
import type { AuthedEnv } from '../../http/context.ts';
import { validate } from '../../http/validate.ts';

const categoryInput = z.object({
	slug: slugSchema,
	name: z.string().trim().min(1).max(60),
	icon: z.enum(iconNames as [string, ...string[]]).default('pin'),
	sortOrder: z.number().int().default(0),
});
const tagInput = z.object({ slug: slugSchema, name: z.string().trim().min(1).max(60) });

/** Mounted at /admin/taxonomy. Deletes are refused while in use (409) — never cascades. */
export const taxonomyAdmin = new Hono<AuthedEnv>()
	.put('/categories', validate('json', categoryInput), async (c) =>
		c.json(await c.get('ctx').repos.taxonomy.upsertCategory(c.req.valid('json'))),
	)
	.delete('/categories/:id', async (c) => {
		const t = c.get('ctx').repos.taxonomy;
		const used = await t.countCategoryUse(c.req.param('id'));
		if (used > 0) throw new HTTPException(409, { message: `Category is used by ${used} places` });
		await t.deleteCategory(c.req.param('id'));
		return c.body(null, 204);
	})
	.put('/tags', validate('json', tagInput), async (c) =>
		c.json(await c.get('ctx').repos.taxonomy.upsertTag(c.req.valid('json'))),
	)
	.delete('/tags/:id', async (c) => {
		const t = c.get('ctx').repos.taxonomy;
		const used = await t.countTagUse(c.req.param('id'));
		if (used > 0) throw new HTTPException(409, { message: `Tag is used by ${used} places` });
		await t.deleteTag(c.req.param('id'));
		return c.body(null, 204);
	});
