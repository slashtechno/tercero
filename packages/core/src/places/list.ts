import {
	decodeCursor,
	distanceKm,
	encodeCursor,
	isOpenAt,
	type OpenStatus,
	openStatus,
	type PlaceListQuery,
	type PlacePinsQuery,
	type PlaceStatus,
	parseHours,
	parseLatLng,
} from '@tercero/shared';
import type { Ctx } from '../context.ts';
import { DomainError } from '../errors.ts';

/** What listing needs to know about a place. Its hours are in its city's timezone. */
type Listed = { lat: number; lng: number; hours: unknown; community: { timezone: string } };

/** `openNow` filters after the database page, so one request may scan a few pages to fill its own. */
const MAX_NAME_SCANS = 10;

/**
 * Place listing for public and staff views. Every mode pages with a keyset cursor (see shared/cursor.ts),
 * so places added or removed between two pages never skip or repeat results.
 * - `sort=name` (default without `q`): the database orders and pages by (name, id).
 * - `sort=relevance` (default with `q`) / `sort=distance` (needs `near`): the matching places are ranked in
 *   memory (id, position and hours only) and the cursor is (rank or distance, id). Cost grows with the number of
 *   places matching one request, which is fine for thousands of places; revisit at tens of thousands.
 * - Without `communityId`, places from every city are listed. `within` keeps those inside a box on the map.
 * - `openNow=true` keeps only places whose known hours say they are open (hours are JSON in the timezone of the place's city).
 */
export async function listPlaces(
	ctx: Ctx,
	q: PlaceListQuery,
	opts: { status?: PlaceStatus | 'ALL' } = {},
) {
	const matches = q.q ? await ctx.repos.places.search(q.communityId, q.q) : null;
	const rankOf = new Map(matches?.map((m) => [m.id, m.rank]));
	const ids = matches?.map((m) => m.id);
	const near = q.near ? parseLatLng(q.near) : null;
	const sort = q.sort ?? (q.q ? 'relevance' : 'name');
	const now = new Date();

	const enrich = <T extends Listed>(p: T) => ({
		...p,
		distanceKm: near ? distanceKm(near, p) : null,
		opening: openStatus(parseHours(p.hours), now, p.community.timezone),
	});
	const keep = (p: { opening: OpenStatus | null }) =>
		q.openNow !== 'true' || p.opening?.open === true;

	if (sort === 'name') {
		const fetchPage = (cursor: string | undefined) =>
			ctx.repos.places.list(q.communityId, { ...q, cursor }, { ...opts, ids });
		return fillPage(q.limit, q.cursor, fetchPage, enrich, keep);
	}

	const byDistance = sort === 'distance' && near !== null;
	const rows = (await ctx.repos.places.rankable(q.communityId, q, { ...opts, ids }))
		.map((p) => ({ ...p, ...enrich(p) }))
		.filter(keep)
		.map((p) => ({ id: p.id, key: byDistance ? (p.distanceKm ?? 0) : (rankOf.get(p.id) ?? 0) }));
	// Distance ascending, relevance descending; ties break on id in the same direction.
	const dir = byDistance ? 1 : -1;
	rows.sort((a, b) => dir * (a.key - b.key) || dir * a.id.localeCompare(b.id));

	const after = rankedAfter(q.cursor);
	const rest = after
		? rows.filter(
				(r) =>
					dir * (r.key - after.key) > 0 ||
					(r.key === after.key && dir * r.id.localeCompare(after.id) > 0),
			)
		: rows;
	const page = rest.slice(0, q.limit);
	const last = page.at(-1);
	const summaries = await ctx.repos.places.summaries(page.map((r) => r.id));
	return {
		items: summaries.map(enrich),
		nextCursor: rest.length > q.limit && last ? encodeCursor(last.key, last.id) : null,
	};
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

/**
 * Name-ordered pages from the database, skipping rows that `keep` rejects until `limit` rows are collected
 * (or MAX_NAME_SCANS pages are read, in which case the page is short and the cursor still moves forward).
 */
async function fillPage<P extends { id: string; name: string }, E>(
	limit: number,
	start: string | undefined,
	fetchPage: (cursor: string | undefined) => Promise<{ items: P[]; nextCursor: string | null }>,
	enrich: (p: P) => E,
	keep: (p: E) => boolean,
) {
	const items: E[] = [];
	let cursor = start;
	for (let scans = 0; scans < MAX_NAME_SCANS; scans++) {
		const page = await fetchPage(cursor);
		for (const [i, row] of page.items.entries()) {
			const place = enrich(row);
			if (!keep(place)) continue;
			items.push(place);
			if (items.length < limit) continue;
			const more = i < page.items.length - 1 || page.nextCursor !== null;
			return { items, nextCursor: more ? encodeCursor(row.name, row.id) : null };
		}
		if (page.nextCursor === null) return { items, nextCursor: null };
		cursor = page.nextCursor;
	}
	return { items, nextCursor: cursor ?? null };
}

/** The shared schema already rejects malformed cursors; ranked ones must also hold a number. */
function rankedAfter(cursor: string | undefined): { key: number; id: string } | null {
	if (cursor === undefined) return null;
	const decoded = decodeCursor(cursor);
	const [key, id] = decoded ?? [];
	if (typeof key !== 'number' || id === undefined)
		throw new DomainError('INVALID', 'Invalid cursor');
	return { key, id };
}
