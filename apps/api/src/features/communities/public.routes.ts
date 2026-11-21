import { communityBySlugOr404 } from '@tercero/core';
import { paginationSchema } from '@tercero/shared';
import { Hono } from 'hono';
import type { AppEnv } from '../../http/context.ts';
import { jsonPage } from '../../http/page.ts';
import { validate } from '../../http/validate.ts';

export const communitiesPublic = new Hono<AppEnv>()
	.get('/', async (c) => c.json(await c.get('ctx').repos.communities.list()))
	.get('/:slug', async (c) => {
		const ctx = c.get('ctx');
		const community = await communityBySlugOr404(ctx, c.req.param('slug'));
		const principal = c.get('principal');
		const [stats, following] = await Promise.all([
			ctx.repos.communities.stats(community.id),
			principal ? ctx.repos.communities.isFollowing(community.id, principal.userId) : false,
		]);
		return c.json({ ...community, stats, following });
	})
	.get('/:slug/categories', async (c) => {
		const ctx = c.get('ctx');
		const community = await communityBySlugOr404(ctx, c.req.param('slug'));
		return c.json(await ctx.repos.taxonomy.listCategoriesInCommunity(community.id));
	})
	.get('/:slug/activity', validate('query', paginationSchema), async (c) => {
		const ctx = c.get('ctx');
		const community = await communityBySlugOr404(ctx, c.req.param('slug'));
		const page = await ctx.repos.placeEvents.listForCommunity(community.id, c.req.valid('query'));
		// Credit the submitter by PUBLIC name only; deleted or opted-out members stay anonymous.
		return c.json(
			jsonPage(page, ({ suggestion, ...e }) => {
				const by = suggestion?.submittedBy;
				return { ...e, by: by && !by.deletedAt && by.publicCredit ? by.displayName : null };
			}),
		);
	});
