import { parseFacts, parseHours, quickFacts } from '@tercero/shared';
import type { Ctx } from '../context.ts';

/**
 * The filters worth offering in one community: a filter that no place could match only leads to an empty list.
 * `facts` are the quick facts at least one place has. `hours` is true when at least one place has known hours.
 */
export async function filterOptions(ctx: Ctx, communityId: string) {
	const [categories, places] = await Promise.all([
		ctx.repos.taxonomy.listCategoriesInCommunity(communityId),
		ctx.repos.places.filterable(communityId),
	]);
	const known = places.map((p) => parseFacts(p.attributes));
	return {
		categories,
		facts: quickFacts.map((f) => f.key).filter((key) => known.some((facts) => facts[key] === true)),
		hours: places.some((p) => parseHours(p.hours) !== null),
	};
}
