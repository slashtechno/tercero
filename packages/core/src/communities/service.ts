import type { Ctx } from '../context.ts';
import { DomainError } from '../errors.ts';

export async function followCommunity(ctx: Ctx, communityId: string, userId: string) {
	if (!(await ctx.repos.communities.findById(communityId)))
		throw new DomainError('NOT_FOUND', 'Community not found');
	return ctx.repos.communities.follow(communityId, userId);
}
