import { staffApi } from '$features/staff/api.ts';
import type { QueueItem } from '$lib/api/types.ts';

/**
 * The waiting suggestion to open after this one: the next in the queue (oldest first), else the first that is left.
 * `back` is the list the reviewer came from; its city filter still applies.
 */
export async function nextWaiting(
	current: { id: string; createdAt: string },
	back: string,
): Promise<QueueItem | null> {
	const communityId = new URLSearchParams(back.split('?')[1]).get('communityId') ?? undefined;
	const { items } = await staffApi.suggestions({ status: 'PENDING', communityId });
	const others = items.filter((s) => s.id !== current.id);
	return others.find((s) => s.createdAt >= current.createdAt) ?? others[0] ?? null;
}
