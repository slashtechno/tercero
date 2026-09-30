import { communityBySlugOr404 } from '@tercero/core';
import { paginationSchema } from '@tercero/shared';
import { Hono } from 'hono';
import type { AppEnv } from '../../http/context.ts';
import { validate } from '../../http/validate.ts';

const LEADERBOARD_DAYS = 90;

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
	.get('/:slug/activity', validate('query', paginationSchema), async (c) => {
		const ctx = c.get('ctx');
		const community = await communityBySlugOr404(ctx, c.req.param('slug'));
		const page = await ctx.repos.placeEvents.listForCommunity(community.id, c.req.valid('query'));
		// Credit the submitter by PUBLIC name only; deleted or opted-out members stay anonymous.
		const items = page.items.map(({ suggestion, ...e }) => {
			const by = suggestion?.submittedBy;
			return { ...e, by: by && !by.deletedAt && by.publicCredit ? by.displayName : null };
		});
		return c.json({ items, nextCursor: page.nextCursor });
	})
	.get('/:slug/leaderboard', async (c) => {
		const ctx = c.get('ctx');
		const community = await communityBySlugOr404(ctx, c.req.param('slug'));
		const since = new Date(Date.now() - LEADERBOARD_DAYS * 86_400_000);
		return c.json({
			days: LEADERBOARD_DAYS,
			items: await ctx.repos.communities.leaderboard(community.id, since),
		});
	});
