import type {
	CategorySlug,
	PlaceDetails,
	PlaceEventKind,
	PlacePatch,
	PlaceStatus,
} from '@tercero/shared';
import type { InferRequestType } from 'hono/client';
import { PUBLIC_API_BASE_URL } from '$env/static/public';
import { api, unwrap } from '$lib/api/client.ts';
import { authHeaders } from '$lib/auth/session.svelte.ts';
import { saveFile } from '$lib/platform';

type Decision = 'APPROVED' | 'REJECTED';
const s = api.staff;

/** Every /staff call the moderator screens make. `communityId` is only ever a filter. */
export const staffApi = {
	suggestions: (
		filter: Omit<InferRequestType<typeof s.suggestions.$get>['query'], 'cursor' | 'limit'>,
		cursor?: string,
	) => unwrap(s.suggestions.$get({ query: { ...filter, cursor, limit: '50' } })),
	suggestion: (id: string) => unwrap(s.suggestions[':id'].$get({ param: { id } })),
	/** `payload` is the moderator's corrected version, for an approval with changes. */
	review: (id: string, decision: Decision, note: string, payload?: Record<string, unknown>) =>
		unwrap(s.suggestions[':id'].review.$post({ param: { id }, json: { decision, note, payload } })),
	reviewBatch: (ids: string[], decision: Decision, note = '') =>
		unwrap(s.suggestions['review-batch'].$post({ json: { ids, decision, note } })),
	pendingImages: (communityId?: string, cursor?: string) =>
		unwrap(s.images.pending.$get({ query: { communityId, cursor } })),
	moderateImage: (id: string, status: Decision) =>
		unwrap(s.images[':id'].status.$post({ param: { id }, json: { status } })),
	places: (
		filter: {
			communityId?: string;
			q?: string;
			category?: CategorySlug;
			status?: PlaceStatus;
		},
		cursor?: string,
	) => unwrap(s.places.$get({ query: { ...filter, cursor, limit: '50' } })),
	/** Changes to places: everywhere, in one community, or of one place. */
	changes: (
		filter: { communityId?: string; placeId?: string; kind?: PlaceEventKind },
		cursor?: string,
	) => unwrap(s.places.events.$get({ query: { ...filter, cursor } })),
	createPlace: (communityId: string, place: PlaceDetails) =>
		unwrap(s.places.$post({ json: { communityId, place } })),
	deleteImage: (id: string) => unwrap(s.images[':id'].$delete({ param: { id } })),
	reorderImages: (placeId: string, orderedIds: string[]) =>
		unwrap(s.images.reorder.$post({ json: { placeId, orderedIds } })),
	place: (id: string) => unwrap(s.places[':id'].$get({ param: { id } })),
	patchPlace: (id: string, json: PlacePatch) =>
		unwrap(s.places[':id'].$patch({ param: { id }, json })),
	deletePlace: (id: string) => unwrap(api.admin.places[':id'].$delete({ param: { id } })),
	setStatus: (id: string, status: PlaceStatus) =>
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
