import type { PlacePatch, SuggestionStatus } from '@tercero/shared';
import { PUBLIC_API_BASE_URL } from '$env/static/public';
import { api, unwrap } from '$lib/api/client.ts';
import type { PendingImage, Suggestion } from '$lib/api/types.ts';
import { authHeaders } from '$lib/auth/session.svelte.ts';

type Decision = 'APPROVED' | 'REJECTED';
const s = api.staff;

/** Every /staff call the moderator screens make. `communityId` is only ever a filter. */
export const staffApi = {
	queue: (status: SuggestionStatus = 'PENDING', communityId?: string) =>
		unwrap(s.suggestions.$get({ query: { status, communityId } })) as Promise<{
			items: Suggestion[];
			nextCursor: string | null;
		}>,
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
	/** CSV is a file, not JSON: fetch with auth headers and hand the browser a download. */
	async exportCsv(communityId: string, filename: string) {
		const res = await fetch(
			`${PUBLIC_API_BASE_URL}/staff/places/export.csv?communityId=${communityId}`,
			{ headers: await authHeaders() },
		);
		if (!res.ok) throw new Error(`Export failed (${res.status})`);
		const url = URL.createObjectURL(await res.blob());
		const a = Object.assign(document.createElement('a'), { href: url, download: filename });
		a.click();
		URL.revokeObjectURL(url);
	},
};
