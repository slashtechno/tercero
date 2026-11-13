import {
	communityOr404,
	listPlaces,
	mergePlaces,
	patchPlace,
	placeOr404,
	setPlaceStatus,
} from '@tercero/core';
import {
	idSchema,
	paginationSchema,
	placeListQuerySchema,
	placePatchSchema,
	placeStatuses,
} from '@tercero/shared';
import { Hono } from 'hono';
import { z } from 'zod';
import type { AuthedEnv } from '../../http/context.ts';
import { validate } from '../../http/validate.ts';
import { placesCsv } from './export.ts';
import { serializePlace } from './serialize.ts';

const communityQuery = z.object({ communityId: idSchema });

/** Mounted at /staff/places. Moderators edit directly; members go via suggestions. */
export const placesStaff = new Hono<AuthedEnv>()
	.get('/', validate('query', placeListQuerySchema.extend(communityQuery.shape)), async (c) => {
		const ctx = c.get('ctx');
		const community = await communityOr404(ctx, c.req.valid('query').communityId);
		const page = await listPlaces(ctx, community, c.req.valid('query'), {
			includeUnpublished: true,
		});
		return c.json({ ...page, items: page.items.map((p) => serializePlace(ctx, p, true)) });
	})
	// Declared before '/:id' so "export.csv" is not read as an id.
	.get('/export.csv', validate('query', communityQuery), async (c) => {
		const ctx = c.get('ctx');
		const community = await communityOr404(ctx, c.req.valid('query').communityId);
		const rows = await ctx.repos.places.exportRows(community.id);
		return c.body(placesCsv(rows), 200, {
			'Content-Type': 'text/csv; charset=utf-8',
			'Content-Disposition': `attachment; filename="${community.slug}-places.csv"`,
		});
	})
	.get('/:id', async (c) =>
		c.json(serializePlace(c.get('ctx'), await placeOr404(c.get('ctx'), c.req.param('id')), true)),
	)
	.get('/:id/history', validate('query', paginationSchema), async (c) => {
		const page = await c
			.get('ctx')
			.repos.placeEvents.listForPlace(c.req.param('id'), c.req.valid('query'));
		return c.json({
			items: page.items.map(({ actor, suggestion, ...e }) => ({
				...e,
				actor: actor?.displayName ?? null,
				suggestion: suggestion && {
					id: suggestion.id,
					type: suggestion.type,
					note: suggestion.note,
					submittedBy: suggestion.submittedBy?.displayName ?? null,
				},
			})),
			nextCursor: page.nextCursor,
		});
	})
	.patch('/:id', validate('json', placePatchSchema), async (c) => {
		const ctx = c.get('ctx');
		const actor = { userId: c.get('principal').userId };
		const place = await patchPlace(ctx, c.req.param('id'), c.req.valid('json'), actor);
		return c.json(serializePlace(ctx, place, true));
	})
	.post('/:id/status', validate('json', z.object({ status: z.enum(placeStatuses) })), async (c) => {
		const actor = { userId: c.get('principal').userId };
		const { status } = c.req.valid('json');
		return c.json(await setPlaceStatus(c.get('ctx'), c.req.param('id'), status, actor));
	})
	.post('/:id/merge', validate('json', z.object({ intoPlaceId: idSchema })), async (c) => {
		const ctx = c.get('ctx');
		const actor = { userId: c.get('principal').userId };
		// mergePlaces refuses places from different communities.
		const merged = await mergePlaces(
			ctx,
			c.req.param('id'),
			c.req.valid('json').intoPlaceId,
			actor,
		);
		return c.json(serializePlace(ctx, merged, true));
	});
