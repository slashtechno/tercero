import {
	decodeCursor,
	distanceKm,
	encodeCursor,
	isOpenAt,
	openStatus,
	type PlaceListQuery,
	type PlacePinsQuery,
	type PlaceStatus,
	parseFacts,
	parseHours,
	parseLatLng,
} from '@tercero/shared';
import type { Ctx } from '../context.ts';
import { DomainError } from '../errors.ts';

/** What listing needs to know about a place. Its hours are in its city's timezone. */
type Listed = { lat: number; lng: number; hours: unknown; community: { timezone: string } };

/** How much is known about a place: its answered facts, and its hours. */
const known = (p: { attributes: unknown; hours: unknown }) =>
	Object.keys(parseFacts(p.attributes)).length + (p.hours ? 1 : 0);

/**
 * Place listing for public and staff views, of one city or of all of them. The order is the best match first with `q`,
 * the closest first with `near`, and otherwise the places we know most about. `sort=recent` puts the last confirmed first.
 *
 * Every match gets a score in memory (highest first), then one page of full rows is read. Cost grows with the number of
 * places matching one request, which is fine for thousands; revisit at tens of thousands. The cursor is (score, id), so
 * places added or removed between two pages never skip or repeat results.
 */
export async function listPlaces(
	ctx: Ctx,
	q: PlaceListQuery,
	opts: { status?: PlaceStatus | 'ALL' } = {},
) {
	const matches = q.q ? await ctx.repos.places.search(q.communityId, q.q) : null;
	const rankOf = matches && new Map(matches.map((m) => [m.id, m.rank]));
	const near = q.near ? parseLatLng(q.near) : null;
	const now = new Date();
	const enrich = <T extends Listed>(p: T) => ({
		...p,
		distanceKm: near ? distanceKm(near, p) : null,
		opening: openStatus(parseHours(p.hours), now, p.community.timezone),
	});

	const all = await ctx.repos.places.rankable(q.communityId, q, {
		...opts,
		ids: matches?.map((m) => m.id),
	});
	const score = (p: (typeof all)[number]) => {
		if (q.sort === 'recent') return p.verifiedAt?.getTime() ?? 0;
		if (rankOf) return rankOf.get(p.id) ?? 0;
		return near ? -distanceKm(near, p) : known(p);
	};
	const after = scoreCursor(q.cursor);
	const rest = all
		.filter((p) => q.openNow !== 'true' || enrich(p).opening?.open)
		.map((p) => ({ id: p.id, score: score(p) }))
		.sort(byScore)
		.filter((p) => !after || byScore(after, p) < 0);

	const page = rest.slice(0, q.limit);
	const last = page.at(-1);
	const summaries = await ctx.repos.places.summaries(page.map((p) => p.id));
	return {
		items: summaries.map(enrich),
		nextCursor: rest.length > q.limit && last ? encodeCursor(last.score, last.id) : null,
	};
}

type Scored = { score: number; id: string };
/** Highest score first; the id breaks ties. */
const byScore = (a: Scored, b: Scored) => b.score - a.score || b.id.localeCompare(a.id);

/** The shared schema already rejects malformed cursors; these must also hold a number. */
function scoreCursor(cursor: string | undefined): Scored | null {
	if (cursor === undefined) return null;
	const [score, id] = decodeCursor(cursor) ?? [];
	if (typeof score !== 'number' || id === undefined)
		throw new DomainError('INVALID', 'Invalid cursor');
	return { score, id };
}

/** The most pins one map request returns. Far above the whole catalog today. */
export const MAX_PINS = 5000;

/**
 * Every place matching the filters, as light pins for the map (see `listPlaces` for the filter rules). Not paged:
 * the map must show all of them. If more than MAX_PINS match, the first MAX_PINS by name come back and `truncated`
 * is true, so the screen can say so instead of silently dropping places.
 */
export async function listPins(ctx: Ctx, q: PlacePinsQuery) {
	const matches = q.q ? await ctx.repos.places.search(q.communityId, q.q) : null;
	// Without `openNow` the database can stop at the cap. With it, hours are read in memory, so every match loads.
	const rows = await ctx.repos.places.pins(
		q.communityId,
		q,
		{ ids: matches?.map((m) => m.id) },
		q.openNow === 'true' ? undefined : MAX_PINS + 1,
	);
	const now = new Date();
	const open = rows.filter(
		(p) => q.openNow !== 'true' || isOpenAt(parseHours(p.hours), now, p.community.timezone),
	);
	return {
		pins: open.slice(0, MAX_PINS).map(({ hours: _hours, community, ...pin }) => ({
			...pin,
			community: { slug: community.slug },
		})),
		truncated: open.length > MAX_PINS,
	};
}
