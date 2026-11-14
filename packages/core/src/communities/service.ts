import type { Ctx } from '../context.ts';
import { DomainError } from '../errors.ts';

export async function communityOr404(ctx: Ctx, id: string) {
	const community = await ctx.repos.communities.findById(id);
	if (!community) throw new DomainError('NOT_FOUND', 'Community not found');
	return community;
}

export async function communityBySlugOr404(ctx: Ctx, slug: string) {
	const community = await ctx.repos.communities.findBySlug(slug);
	if (!community) throw new DomainError('NOT_FOUND', 'Community not found');
	return community;
}

export async function followCommunity(ctx: Ctx, communityId: string, userId: string) {
	await communityOr404(ctx, communityId);
	return ctx.repos.communities.follow(communityId, userId);
}

/** Refuses while the community still has places (409). Nothing cascades. */
export async function deleteCommunity(ctx: Ctx, id: string) {
	const count = await ctx.repos.communities.countPlaces(id);
	if (count > 0)
		throw new DomainError(
			'CONFLICT',
			`Community still has ${count} places; archive or move them first`,
		);
	await ctx.repos.communities.delete(id);
}
