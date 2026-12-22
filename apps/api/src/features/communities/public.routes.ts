import { communityBySlugOr404, filterOptions } from '@tercero/core';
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
	.get('/:slug/filters', async (c) => {
		const ctx = c.get('ctx');
		const community = await communityBySlugOr404(ctx, c.req.param('slug'));
		return c.json(await filterOptions(ctx, community.id));
	})
	.get('/:slug/activity', validate('query', paginationSchema), async (c) => {
		const ctx = c.get('ctx');
		const community = await communityBySlugOr404(ctx, c.req.param('slug'));
		const page = await ctx.repos.placeEvents.listForCommunity(community.id, c.req.valid('query'));
		// Credit the member who suggested it, else the moderator who did it. PUBLIC name only; deleted or opted-out
		// people stay anonymous.
		return c.json(
			jsonPage(page, ({ suggestion, actor, ...e }) => {
				const by = suggestion ? suggestion.submittedBy : actor;
				return { ...e, by: by && !by.deletedAt && by.publicCredit ? by.displayName : null };
			}),
		);
	});
