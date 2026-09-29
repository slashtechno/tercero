import type { Ctx } from '@tercero/core';
import { DomainError } from '@tercero/core';

export async function communityOr404(ctx: Ctx, slug: string) {
	const community = await ctx.repos.communities.findBySlug(slug);
	if (!community) throw new DomainError('NOT_FOUND', 'Community not found');
	return community;
}
