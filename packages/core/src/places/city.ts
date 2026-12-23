import { communityAt, type LatLng, type PlaceDetails, uniqueSlug } from '@tercero/shared';
import type { Ctx } from '../context.ts';
import { DomainError } from '../errors.ts';

// The pin decides the city. A place stores its city, and this file is the only one that works it out: when a place is
// added or its pin moves, and again for every place when a city changes.

/** The city whose area has this pin: the one with the closest centre when areas overlap. Null outside all of them. */
export const cityAt = async (ctx: Ctx, pin: LatLng) =>
	communityAt(await ctx.repos.communities.list(), pin);

/** For a new place, which has to be in a city. */
export async function cityForNewPlace(ctx: Ctx, pin: LatLng) {
	const city = await cityAt(ctx, pin);
	if (!city) throw new DomainError('INVALID', 'No city covers this location yet');
	return city;
}

/** The address of a place follows its name. An old address stops working after a rename or a move to another city. */
export const placeSlug = (ctx: Ctx, communityId: string, name: string, id?: string) =>
	uniqueSlug(name, (slug) => ctx.repos.places.slugTaken(communityId, slug, id));

/**
 * Works out the city of every place and every waiting new place again, after a city changed. One that no city covers
 * stays where it is. `without` is a city about to be deleted. Returns how many places moved. Run it in a transaction.
 */
export async function refilePlaces(ctx: Ctx, without?: string) {
	const [all, places, waiting] = [
		await ctx.repos.communities.list(),
		await ctx.repos.places.pinsOfAll(),
		await ctx.repos.suggestions.waitingNewPlaces(),
	];
	const cities = all.filter((c) => c.id !== without);
	let moved = 0;
	for (const place of places) {
		const city = communityAt(cities, place);
		if (!city || city.id === place.communityId) continue;
		const slug = await placeSlug(ctx, city.id, place.name, place.id);
		await ctx.repos.places.update(place.id, { communityId: city.id, slug });
		moved++;
	}
	for (const { id, communityId, payload } of waiting) {
		const city = communityAt(cities, (payload as PlaceDetails).location);
		if (city && city.id !== communityId) await ctx.repos.suggestions.setCity(id, city.id);
	}
	return moved;
}
