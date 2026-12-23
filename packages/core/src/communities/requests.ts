import { type CityRequestInput, communityAt, shortCityName } from '@tercero/shared';
import type { Ctx } from '../context.ts';
import { DomainError } from '../errors.ts';
import { notify } from '../notifications/service.ts';
import { cityAt } from '../places/city.ts';

/** A member asks for a city that is not here yet. */
export async function requestCity(ctx: Ctx, userId: string, input: CityRequestInput) {
	const city = await cityAt(ctx, input);
	if (city) throw new DomainError('CONFLICT', `${city.name} covers this already`);
	await ctx.repos.cityRequests.add(userId, input);
}

/** Removes the requests that a city covers now, and returns them with that city. Run it in the change to the city. */
export async function takeAnsweredRequests(ctx: Ctx) {
	const cities = await ctx.repos.communities.list();
	const answered = (await ctx.repos.cityRequests.list()).flatMap((request) => {
		const city = communityAt(cities, request);
		return city ? [{ request, city }] : [];
	});
	await ctx.repos.cityRequests.deleteMany(answered.map((a) => a.request.id));
	return answered;
}

/** Tells everyone who asked, once per city however many points in it they asked for. Run it after the change is saved: email is slow, and cannot be taken back. */
export async function tellRequesters(
	ctx: Ctx,
	answered: Awaited<ReturnType<typeof takeAnsweredRequests>>,
) {
	const once = new Map(answered.map((a) => [`${a.request.userId} ${a.city.id}`, a]));
	await Promise.all(
		[...once.values()].map(({ request, city }) =>
			notify(ctx, request.userId, {
				kind: 'city_added',
				payload: { communitySlug: city.slug, cityName: shortCityName(request.name) },
			}),
		),
	);
}
