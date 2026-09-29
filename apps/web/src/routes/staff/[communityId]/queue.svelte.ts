import { api, unwrap } from '$lib/api/client.ts';
import type { PendingImage, Suggestion } from '$lib/api/types.ts';

/** Shared loader for the staff queue page and the review page's "next" navigation. */
export function staffFor(communityId: string) {
	const base = api.staff.communities[':communityId'];
	const param = { communityId };
	return {
		suggestions: (status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'WITHDRAWN' = 'PENDING') =>
			unwrap(base.suggestions.$get({ param, query: { status } })) as Promise<{
				items: Suggestion[];
				nextCursor: string | null;
			}>,
		pendingImages: () => unwrap(base.images.pending.$get({ param })) as Promise<PendingImage[]>,
		moderateImage: (id: string, status: 'APPROVED' | 'REJECTED') =>
			unwrap(base.images[':id'].status.$post({ param: { ...param, id }, json: { status } })),
		deleteImage: (id: string) => unwrap(base.images[':id'].$delete({ param: { ...param, id } })),
		suggestion: (id: string) => unwrap(base.suggestions[':id'].$get({ param: { ...param, id } })),
		review: (id: string, decision: 'APPROVED' | 'REJECTED', note: string) =>
			unwrap(
				base.suggestions[':id'].review.$post({ param: { ...param, id }, json: { decision, note } }),
			),
		place: (id: string) => unwrap(base.places[':id'].$get({ param: { ...param, id } })),
		patchPlace: (id: string, json: Record<string, unknown>) =>
			unwrap(base.places[':id'].$patch({ param: { ...param, id }, json })),
		setStatus: (id: string, status: 'PUBLISHED' | 'ARCHIVED' | 'CLOSED') =>
			unwrap(base.places[':id'].status.$post({ param: { ...param, id }, json: { status } })),
		members: () => unwrap(base.members.$get({ param })),
		searchUsers: (q: string) => unwrap(base.members.search.$get({ param, query: { q } })),
		setMember: (userId: string, role: 'MEMBER' | 'MODERATOR' | 'ADMIN') =>
			unwrap(base.members.$put({ param, json: { userId, role } })),
		removeMember: (userId: string) =>
			unwrap(base.members[':userId'].$delete({ param: { ...param, userId } })),
		listPlaces: (q: string) =>
			unwrap(base.places.$get({ param, query: { q: q || undefined, limit: '50' } })),
	};
}
