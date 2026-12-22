import {
	communityOr404,
	createPlace,
	DomainError,
	listPlaces,
	mergePlaces,
	patchPlace,
	placeOr404,
	setPlaceStatus,
} from '@tercero/core';
import {
	idParam,
	idSchema,
	paginationSchema,
	placeCreateSchema,
	placeListQuerySchema,
	placeMergeSchema,
	placePatchSchema,
	placeStatuses,
	placeStatusSchema,
} from '@tercero/shared';
import { Hono } from 'hono';
import { z } from 'zod';
import type { AuthedEnv } from '../../http/context.ts';
import { jsonPage } from '../../http/page.ts';
import { validate } from '../../http/validate.ts';
import { placesCsv } from './export.ts';
import { serializePlace } from './serialize.ts';

const communityQuery = z.object({ communityId: idSchema });

/** Mounted at /staff/places. Moderators create and edit directly; members go via suggestions. */
export const placesStaff = new Hono<AuthedEnv>()
	.get(
		'/',
		validate(
			'query',
			placeListQuerySchema.extend({
				...communityQuery.partial().shape,
				status: z.enum([...placeStatuses, 'ALL']).default('ALL'),
			}),
		),
		async (c) => {
			const ctx = c.get('ctx');
			const { communityId } = c.req.valid('query');
			// Opening hours are in each community's timezone, so "open now" needs one community.
			if (!communityId && c.req.valid('query').openNow === 'true')
				throw new DomainError('INVALID', 'Pick a community to filter by open now');
			const community = communityId ? await communityOr404(ctx, communityId) : null;
			const page = await listPlaces(ctx, community, c.req.valid('query'), {
				status: c.req.valid('query').status,
			});
			return c.json(jsonPage(page, (p) => serializePlace(ctx, p, true)));
		},
	)
	// The two fixed paths come before '/:id', so they are not read as an id.
	.get(
		'/events',
		validate('query', paginationSchema.extend(communityQuery.partial().shape)),
		async (c) => c.json(await c.get('ctx').repos.placeEvents.list(c.req.valid('query'))),
	)
	.get('/export.csv', validate('query', communityQuery), async (c) => {
		const ctx = c.get('ctx');
		const community = await communityOr404(ctx, c.req.valid('query').communityId);
		const rows = await ctx.repos.places.exportRows(community.id);
		return c.body(placesCsv(rows), 200, {
			'Content-Type': 'text/csv; charset=utf-8',
			'Content-Disposition': `attachment; filename="${community.slug}-places.csv"`,
		});
	})
	.post('/', validate('json', placeCreateSchema), async (c) => {
		const ctx = c.get('ctx');
		const { userId } = c.get('principal');
		const { communityId, place } = c.req.valid('json');
		const created = await createPlace(ctx, communityId, place, userId, { userId });
		return c.json(serializePlace(ctx, created, true), 201);
	})
	.get('/:id', validate('param', idParam), async (c) =>
		c.json(
			serializePlace(c.get('ctx'), await placeOr404(c.get('ctx'), c.req.valid('param').id), true),
		),
	)
	.get(
		'/:id/history',
		validate('param', idParam),
		validate('query', paginationSchema),
		async (c) => {
			const page = await c
				.get('ctx')
				.repos.placeEvents.listForPlace(c.req.valid('param').id, c.req.valid('query'));
			return c.json(page);
		},
	)
	.patch('/:id', validate('param', idParam), validate('json', placePatchSchema), async (c) => {
		const ctx = c.get('ctx');
		const actor = { userId: c.get('principal').userId };
		const place = await patchPlace(ctx, c.req.valid('param').id, c.req.valid('json'), actor);
		return c.json(serializePlace(ctx, place, true));
	})
	.post(
		'/:id/status',
		validate('param', idParam),
		validate('json', placeStatusSchema),
		async (c) => {
			const actor = { userId: c.get('principal').userId };
			const { status } = c.req.valid('json');
			return c.json(await setPlaceStatus(c.get('ctx'), c.req.valid('param').id, status, actor));
		},
	)
	.post('/:id/merge', validate('param', idParam), validate('json', placeMergeSchema), async (c) => {
		const ctx = c.get('ctx');
		const actor = { userId: c.get('principal').userId };
		// mergePlaces refuses places from different communities.
		const merged = await mergePlaces(
			ctx,
			c.req.valid('param').id,
			c.req.valid('json').intoPlaceId,
			actor,
		);
		return c.json(serializePlace(ctx, merged, true));
	});
