import { deleteAccount, renameUser, setUserRole, userDetail } from '@tercero/core';
import {
	adminUserPatchSchema,
	idParam,
	paginationSchema,
	rolePatchSchema,
	roles,
} from '@tercero/shared';
import { Hono } from 'hono';
import { z } from 'zod';
import type { AuthedEnv } from '../../http/context.ts';
import { jsonPage } from '../../http/page.ts';
import { validate } from '../../http/validate.ts';
import { serializeImage, serializePlace } from '../places/serialize.ts';

const page = validate('query', paginationSchema);

/**
 * Mounted at /admin/users. The lists under `/:id/` show what a person contributed. Their suggestions and reviews come
 * from `GET /staff/suggestions` with `submittedById` or `reviewedById`.
 */
export const usersAdmin = new Hono<AuthedEnv>()
	.get(
		'/',
		validate(
			'query',
			paginationSchema.extend({
				q: z.string().max(80).optional(),
				role: z.enum(roles).optional(),
			}),
		),
		async (c) => c.json(await c.get('ctx').repos.users.list(c.req.valid('query'))),
	)
	.get('/:id', validate('param', idParam), async (c) =>
		c.json(await userDetail(c.get('ctx'), c.req.valid('param').id)),
	)
	.get('/:id/places', validate('param', idParam), page, async (c) => {
		const ctx = c.get('ctx');
		const rows = await ctx.repos.places.listCreatedBy(
			c.req.valid('param').id,
			c.req.valid('query'),
		);
		return c.json(jsonPage(rows, (p) => serializePlace(ctx, p, true)));
	})
	.get('/:id/images', validate('param', idParam), page, async (c) => {
		const ctx = c.get('ctx');
		const rows = await ctx.repos.images.listForUploader(
			c.req.valid('param').id,
			c.req.valid('query'),
		);
		return c.json(
			jsonPage(rows, (i) => ({
				...serializeImage(ctx, i),
				status: i.status,
				createdAt: i.createdAt,
				place: i.place,
			})),
		);
	})
	.get('/:id/check-ins', validate('param', idParam), page, async (c) => {
		const { checkIns } = c.get('ctx').repos;
		return c.json(await checkIns.listForUser(c.req.valid('param').id, c.req.valid('query')));
	})
	.get('/:id/changes', validate('param', idParam), page, async (c) => {
		const { placeEvents } = c.get('ctx').repos;
		return c.json(
			await placeEvents.list({ ...c.req.valid('query'), actorId: c.req.valid('param').id }),
		);
	})
	.patch('/:id', validate('param', idParam), validate('json', adminUserPatchSchema), async (c) =>
		c.json(
			await renameUser(c.get('ctx'), c.req.valid('param').id, c.req.valid('json').displayName),
		),
	)
	.patch('/:id/role', validate('param', idParam), validate('json', rolePatchSchema), async (c) =>
		c.json(await setUserRole(c.get('ctx'), c.req.valid('param').id, c.req.valid('json').role)),
	)
	.delete('/:id', validate('param', idParam), async (c) => {
		await deleteAccount(c.get('ctx'), c.req.valid('param').id);
		return c.body(null, 204);
	});
