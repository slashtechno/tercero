import type { PlaceDetails, PlacePatch, SuggestionStatus } from '@tercero/shared';
import { PUBLIC_API_BASE_URL } from '$env/static/public';
import { api, unwrap } from '$lib/api/client.ts';
import { authHeaders } from '$lib/auth/session.svelte.ts';
import { saveFile } from '$lib/platform';

type Decision = 'APPROVED' | 'REJECTED';
const s = api.staff;

/** Every /staff call the moderator screens make. `communityId` is only ever a filter. */
export const staffApi = {
	queue: (status: SuggestionStatus, communityId?: string, cursor?: string) =>
		unwrap(s.suggestions.$get({ query: { status, communityId, cursor, limit: '50' } })),
	suggestion: (id: string) => unwrap(s.suggestions[':id'].$get({ param: { id } })),
	review: (id: string, decision: Decision, note: string) =>
		unwrap(s.suggestions[':id'].review.$post({ param: { id }, json: { decision, note } })),
	reviewBatch: (ids: string[], decision: Decision, note = '') =>
		unwrap(s.suggestions['review-batch'].$post({ json: { ids, decision, note } })),
	pendingImages: (communityId?: string, cursor?: string) =>
		unwrap(s.images.pending.$get({ query: { communityId, cursor } })),
	moderateImage: (id: string, status: Decision) =>
		unwrap(s.images[':id'].status.$post({ param: { id }, json: { status } })),
	places: (communityId: string | undefined, q: string, cursor?: string) =>
		unwrap(s.places.$get({ query: { communityId, q: q || undefined, cursor, limit: '50' } })),
	createPlace: (communityId: string, place: PlaceDetails) =>
		unwrap(s.places.$post({ json: { communityId, place } })),
	place: (id: string) => unwrap(s.places[':id'].$get({ param: { id } })),
	history: (id: string, cursor?: string) =>
		unwrap(s.places[':id'].history.$get({ param: { id }, query: { cursor } })),
	patchPlace: (id: string, json: PlacePatch) =>
		unwrap(s.places[':id'].$patch({ param: { id }, json })),
	deletePlace: (id: string) => unwrap(api.admin.places[':id'].$delete({ param: { id } })),
	setStatus: (id: string, status: 'PUBLISHED' | 'ARCHIVED' | 'CLOSED') =>
		unwrap(s.places[':id'].status.$post({ param: { id }, json: { status } })),
	merge: (id: string, intoPlaceId: string) =>
		unwrap(s.places[':id'].merge.$post({ param: { id }, json: { intoPlaceId } })),
	/** CSV is a file, not JSON: fetch it with auth headers, then hand it to the platform (download or share sheet). */
	async exportCsv(communityId: string, filename: string) {
		const res = await fetch(
			`${PUBLIC_API_BASE_URL}/staff/places/export.csv?communityId=${communityId}`,
			{ headers: await authHeaders() },
		);
		if (!res.ok) throw new Error(`Export failed (${res.status})`);
		return saveFile(filename, await res.text(), 'text/csv');
	},
};
