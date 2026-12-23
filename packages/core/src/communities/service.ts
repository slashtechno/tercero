import { type CommunityInput, type CommunityPatch, uniqueSlug } from '@tercero/shared';
import { type Ctx, scopedCtx } from '../context.ts';
import { DomainError } from '../errors.ts';
import { refilePlaces } from '../places/city.ts';
import { takeAnsweredRequests, tellRequesters } from './requests.ts';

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

/** Runs a change to a city and the moves it causes together. Every place may be read and some moved, so it gets longer. */
const changeCities = <T>(ctx: Ctx, change: (scoped: Ctx) => Promise<T>) =>
	ctx.db.$transaction((tx) => change(scopedCtx(ctx, tx)), { timeout: 30_000 });

/** Saves a city, moves the places it affects, and then tells the people who had asked for it. */
async function saveCity(ctx: Ctx, save: (scoped: Ctx) => ReturnType<typeof communityOr404>) {
	const { answered, ...city } = await changeCities(ctx, async (scoped) => ({
		...(await save(scoped)),
		moved: await refilePlaces(scoped),
		answered: await takeAnsweredRequests(scoped),
	}));
	await tellRequesters(ctx, answered);
	return city;
}

/** Adds a city. Places nearer to it than to their own city move to it: this is how a city is split. */
export function createCommunity(ctx: Ctx, input: CommunityInput) {
	return saveCity(ctx, async (scoped) => {
		const slug = await slugFor(scoped, input.name);
		return scoped.repos.communities.create({ ...input, slug });
	});
}

/** Changes a city. A new centre or radius can move places in or out. */
export function updateCommunity(ctx: Ctx, id: string, patch: CommunityPatch) {
	return saveCity(ctx, async (scoped) => {
		const { name } = await communityOr404(scoped, id);
		const slug = await slugFor(scoped, patch.name ?? name, id);
		return scoped.repos.communities.update(id, { ...patch, slug });
	});
}

/**
 * Deletes a city after moving its places and waiting suggestions to the cities that cover them: this is how two cities
 * are combined. Refuses, and moves nothing, when one would be left without a city (409). Suggestions for a new place
 * that were turned down or withdrawn go with the city.
 */
export function deleteCommunity(ctx: Ctx, id: string) {
	return changeCities(ctx, async (scoped) => {
		const { name } = await communityOr404(scoped, id);
		await refilePlaces(scoped, id);
		const places = await scoped.repos.communities.countPlaces(id);
		const left = places + (await scoped.repos.communities.countWaiting(id));
		if (left > 0)
			throw new DomainError(
				'CONFLICT',
				`No other city covers ${left} of the places and suggestions in ${name}. Make another city's area larger, or delete them first.`,
			);
		await scoped.repos.communities.delete(id);
	});
}
