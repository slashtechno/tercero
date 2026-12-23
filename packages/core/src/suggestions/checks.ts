import type { Suggestion } from '@tercero/db';
import {
	distanceKm,
	type LatLng,
	type PlaceDetails,
	type PlacePatch,
	patchKeys,
} from '@tercero/shared';
import type { Ctx } from '../context.ts';
import type { PlaceEventDetail } from '../places/events.ts';

/**
 * Something a reviewer should know before deciding, and could not see in the suggestion itself. Checks never decide:
 * the review page lists them, and a bulk approval leaves a suggestion that has any. The web words them (`check-text.ts`).
 */
export type SuggestionCheck =
	| { kind: 'listed'; placeId: string; name: string; distanceKm: number; removed: boolean }
	| { kind: 'also_suggested'; suggestionId: string }
	| { kind: 'no_address' }
	| { kind: 'link_in_description' }
	| { kind: 'changed_since'; at: Date }
	| { kind: 'moved_far'; distanceKm: number }
	| { kind: 'already_removed' }
	| { kind: 'recent_check_in'; at: Date };

/** A pin that moves further than this may point at another place. */
const FAR_KM = 0.5;
/** A check-in this recent speaks against a closure report. */
const RECENT_CHECK_IN_MS = 30 * 24 * 3600_000;

type Spot = { name: string; location: LatLng };

/** Letters and digits of any script, without accents: "Café 21" and "cafe21" are the same name. */
const plainName = (s: string) =>
	s
		.normalize('NFKD')
		.toLowerCase()
		.replace(/[^\p{L}\p{N}]/gu, '');

/** New places are compared with places this near. */
const NEAR_KM = 0.5;

/**
 * Near each other, and one name is the other or contains it ("Bent Spoon", "The Bent Spoon"). Being near is not enough:
 * shops downtown are metres apart.
 */
function looksSame(a: Spot, b: Spot) {
	if (distanceKm(a.location, b.location) > NEAR_KM) return false;
	const [x, y] = [plainName(a.name), plainName(b.name)];
	return x.includes(y) || y.includes(x);
}

/** Places that look like the same place as a new one, nearest first. Removed ones too: a closed café must not come back. */
export async function findLikelyDuplicates(ctx: Ctx, communityId: string, details: Spot) {
	const nearby = await ctx.repos.places.nearby(communityId, details.location, NEAR_KM);
	return nearby
		.filter((p) => looksSame(details, { name: p.name, location: p }))
		.map((p) => ({ ...p, distanceKm: distanceKm(details.location, p) }))
		.sort((a, b) => a.distanceKm - b.distanceKm);
}

const hasLink = (text: string | undefined) => /https?:\/\/|www\./i.test(text ?? '');

async function newPlaceChecks(ctx: Ctx, s: Suggestion): Promise<SuggestionCheck[]> {
	const details = s.payload as PlaceDetails;
	const [listed, waiting] = await Promise.all([
		findLikelyDuplicates(ctx, s.communityId, details),
		ctx.repos.suggestions.listOtherPending(s),
	]);
	const checks: SuggestionCheck[] = listed.map((p) => ({
		kind: 'listed',
		placeId: p.id,
		name: p.name,
		distanceKm: p.distanceKm,
		removed: p.status === 'REMOVED',
	}));
	for (const other of waiting)
		if (looksSame(details, other.payload as PlaceDetails))
			checks.push({ kind: 'also_suggested', suggestionId: other.id });
	if (!details.address) checks.push({ kind: 'no_address' });
	if (hasLink(details.description)) checks.push({ kind: 'link_in_description' });
	return checks;
}

/** True when both changes set the same field or fact. Changes to different things do not get in each other's way. */
function overlaps(a: PlacePatch, b: PlacePatch) {
	const keys = new Set(patchKeys(a));
	return patchKeys(b).some((key) => keys.has(key));
}

async function updateChecks(ctx: Ctx, s: Suggestion, placeId: string): Promise<SuggestionCheck[]> {
	const patch = s.payload as PlacePatch;
	const [place, edits, waiting] = await Promise.all([
		ctx.repos.places.findById(placeId),
		ctx.repos.placeEvents.updatesSince(placeId, s.createdAt),
		ctx.repos.suggestions.listOtherPending(s),
	]);
	const checks: SuggestionCheck[] = [];
	const km = place && patch.location ? distanceKm(place, patch.location) : 0;
	if (km > FAR_KM) checks.push({ kind: 'moved_far', distanceKm: km });
	const edit = edits.find((e) =>
		overlaps(patch, (e.detail as PlaceEventDetail['UPDATED']).after ?? {}),
	);
	if (edit) checks.push({ kind: 'changed_since', at: edit.createdAt });
	for (const other of waiting)
		if (overlaps(patch, other.payload as PlacePatch))
			checks.push({ kind: 'also_suggested', suggestionId: other.id });
	if (hasLink(patch.description)) checks.push({ kind: 'link_in_description' });
	return checks;
}

async function closureChecks(ctx: Ctx, s: Suggestion, placeId: string): Promise<SuggestionCheck[]> {
	const [place, checkIn, waiting] = await Promise.all([
		ctx.repos.places.findById(placeId),
		ctx.repos.checkIns.latestAt(placeId),
		ctx.repos.suggestions.listOtherPending(s),
	]);
	const checks: SuggestionCheck[] = [];
	if (place?.status === 'REMOVED') checks.push({ kind: 'already_removed' });
	if (checkIn && Date.now() - checkIn.createdAt.getTime() < RECENT_CHECK_IN_MS)
		checks.push({ kind: 'recent_check_in', at: checkIn.createdAt });
	for (const other of waiting) checks.push({ kind: 'also_suggested', suggestionId: other.id });
	return checks;
}

/** Computed each time, so they are never out of date. A decided suggestion has none. */
export async function suggestionChecks(ctx: Ctx, s: Suggestion): Promise<SuggestionCheck[]> {
	if (s.status !== 'PENDING') return [];
	if (s.type === 'NEW_PLACE') return newPlaceChecks(ctx, s);
	if (!s.placeId) return [];
	return s.type === 'UPDATE_PLACE'
		? updateChecks(ctx, s, s.placeId)
		: closureChecks(ctx, s, s.placeId);
}
