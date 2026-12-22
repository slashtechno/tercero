import { encodeCursor } from '@tercero/shared';
import type { Ctx } from '../context.ts';

/**
 * Everything a person did for places, newest first: what they suggested, whatever became of it, and what they changed
 * directly as staff. An approved suggestion is in the change log too, but counts once, as the suggestion.
 */
export async function listContributions(
	ctx: Ctx,
	userId: string,
	q: { cursor?: string; limit: number },
) {
	// Both lists page by (createdAt, id), so one cursor fits both, and the newest `limit` of the two pages are the page.
	const [sent, made] = await Promise.all([
		ctx.repos.suggestions.listForUser(userId, q),
		ctx.repos.placeEvents.listDirect(userId, q),
	]);
	const all = [
		...sent.items.map((suggestion) => ({
			kind: 'SUGGESTION' as const,
			...at(suggestion),
			suggestion,
		})),
		...made.items.map((change) => ({ kind: 'CHANGE' as const, ...at(change), change })),
	].sort((a, b) => +b.createdAt - +a.createdAt || b.id.localeCompare(a.id));
	const items = all.slice(0, q.limit);
	const last = items.at(-1);
	const more = all.length > q.limit || !!sent.nextCursor || !!made.nextCursor;
	return {
		items,
		nextCursor: more && last ? encodeCursor(last.createdAt.toISOString(), last.id) : null,
	};
}

const at = ({ id, createdAt }: { id: string; createdAt: Date }) => ({ id, createdAt });
