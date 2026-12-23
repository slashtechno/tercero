import { type CommunityInput, type CommunityPatch, uniqueSlug } from '@tercero/shared';
import type { Ctx } from '../context.ts';
import { DomainError } from '../errors.ts';

export async function communityOr404(ctx: Ctx, id: string) {
	const community = await ctx.repos.communities.findById(id);
	if (!community) throw new DomainError('NOT_FOUND', 'City not found');
	return community;
}

export async function communityBySlugOr404(ctx: Ctx, slug: string) {
	const community = await ctx.repos.communities.findBySlug(slug);
	if (!community) throw new DomainError('NOT_FOUND', 'City not found');
	return community;
}

/** The address of a city follows its name. An old address stops working after a rename. */
const slugFor = (ctx: Ctx, name: string, id?: string) =>
	uniqueSlug(name, (slug) => ctx.repos.communities.slugTaken(slug, id));

export async function createCommunity(ctx: Ctx, input: CommunityInput) {
	return ctx.repos.communities.create({ ...input, slug: await slugFor(ctx, input.name) });
}

export async function updateCommunity(ctx: Ctx, id: string, patch: CommunityPatch) {
	const { name } = await communityOr404(ctx, id);
	const slug = await slugFor(ctx, patch.name ?? name, id);
	return ctx.repos.communities.update(id, { ...patch, slug });
}

/** Refuses while the city has places or waiting suggestions (409). Suggestions that were decided go with it. */
export async function deleteCommunity(ctx: Ctx, id: string) {
	const [places, waiting] = await Promise.all([
		ctx.repos.communities.countPlaces(id),
		ctx.repos.communities.countWaiting(id),
	]);
	if (places > 0)
		throw new DomainError('CONFLICT', `This city still has ${places} places. Delete them first.`);
	if (waiting > 0)
		throw new DomainError(
			'CONFLICT',
			`This city still has ${waiting} waiting suggestions. Review them first.`,
		);
	await ctx.repos.communities.delete(id);
}
