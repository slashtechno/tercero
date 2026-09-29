import {
	distanceKm,
	isOpenAt,
	type PlaceListQuery,
	parseHours,
	parseLatLng,
} from '@tercero/shared';
import type { Ctx } from '../context.ts';

type Community = { id: string; timezone: string };

/**
 * Place listing for public and staff views.
 * - `sort=name` (default without `q`): cursor pages straight from the DB.
 * - `sort=relevance` (default with `q`) / `sort=distance` (needs `near`): ranks up to 500 candidates in memory
 *   and returns the best `limit` with no cursor. Fine for a community catalog; revisit past a few thousand places.
 * - `openNow=true` filters after fetching (hours are JSON in the community timezone), so name pages may be short.
 */
export async function listPlaces(
	ctx: Ctx,
	community: Community,
	q: PlaceListQuery,
	opts: { includeUnpublished?: boolean } = {},
) {
	const matches = q.q ? await ctx.repos.places.search(community.id, q.q) : null;
	const rankOf = new Map(matches?.map((m) => [m.id, m.rank]));
	const ids = matches?.map((m) => m.id);
	const near = q.near ? parseLatLng(q.near) : null;
	const sort = q.sort ?? (q.q ? 'relevance' : 'name');
	const now = new Date();

	const enrich = <T extends { lat: number; lng: number; hours: unknown }>(p: T) => ({
		...p,
		distanceKm: near ? distanceKm(near, p) : null,
		openNow: isOpenAt(parseHours(p.hours), now, community.timezone),
	});
	const keep = (p: { openNow: boolean | null }) => q.openNow !== 'true' || p.openNow === true;

	if (sort === 'name') {
		const page = await ctx.repos.places.list(community.id, q, { ...opts, ids });
		return { items: page.items.map(enrich).filter(keep), nextCursor: page.nextCursor };
	}
	const rows = (await ctx.repos.places.candidates(community.id, q, { ...opts, ids }))
		.map(enrich)
		.filter(keep);
	if (sort === 'distance' && near) rows.sort((a, b) => (a.distanceKm ?? 0) - (b.distanceKm ?? 0));
	else rows.sort((a, b) => (rankOf.get(b.id) ?? 0) - (rankOf.get(a.id) ?? 0));
	return { items: rows.slice(0, q.limit), nextCursor: null };
}
