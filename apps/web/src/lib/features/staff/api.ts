import type { PlacePatch, SuggestionStatus } from '@tercero/shared';
import { PUBLIC_API_BASE_URL } from '$env/static/public';
import { type Api, api, type Data, unwrap } from '$lib/api/client.ts';
import type { PendingImage } from '$lib/api/types.ts';
import { authHeaders } from '$lib/auth/session.svelte.ts';
import { saveFile } from '$lib/platform';

type Decision = 'APPROVED' | 'REJECTED';
const s = api.staff;

/** Every /staff call the moderator screens make. `communityId` is only ever a filter. */
export const staffApi = {
	/** One page of the largest size the API allows; callers show "100+" when `nextCursor` is set. */
	queue: (status: SuggestionStatus = 'PENDING', communityId?: string) =>
		unwrap(s.suggestions.$get({ query: { status, communityId, limit: '100' } })),
	suggestion: (id: string) => unwrap(s.suggestions[':id'].$get({ param: { id } })),
	review: (id: string, decision: Decision, note: string) =>
		unwrap(s.suggestions[':id'].review.$post({ param: { id }, json: { decision, note } })),
	reviewBatch: (ids: string[], decision: Decision, note = '') =>
		unwrap(s.suggestions['review-batch'].$post({ json: { ids, decision, note } })),
	pendingImages: (communityId?: string) =>
		unwrap(s.images.pending.$get({ query: { communityId } })) as Promise<PendingImage[]>,
	moderateImage: (id: string, status: Decision) =>
		unwrap(s.images[':id'].status.$post({ param: { id }, json: { status } })),
	places: (communityId: string, q: string) =>
		unwrap(s.places.$get({ query: { communityId, q: q || undefined, limit: '50' } })),
	place: (id: string) => unwrap(s.places[':id'].$get({ param: { id } })),
	history: (id: string) => unwrap(s.places[':id'].history.$get({ param: { id } })),
	patchPlace: (id: string, json: PlacePatch) =>
		unwrap(s.places[':id'].$patch({ param: { id }, json })),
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
