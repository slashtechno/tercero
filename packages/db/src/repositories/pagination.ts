import { decodeCursor, encodeCursor, type Page } from '@tercero/shared';

/**
 * Keyset pagination by `createdAt`, then id, both in the same direction. `createdAtWindow` is the `where`, `orderBy` and
 * `take` for `findMany`: the rows strictly after the cursor, and one more than `limit`, to know whether there is a next
 * page. The cursor's own row need not exist any more. `toDatePage` turns the rows into the page and its cursor.
 */
export function createdAtWindow<Where>(
	q: { cursor?: string; limit: number },
	dir: 'asc' | 'desc',
	where: Where,
	/** The tie-breaker column. Only a table without its own `id` (favorites) sets it. */
	idField = 'id',
) {
	const [key, id] = (q.cursor && decodeCursor(q.cursor)) || [];
	const op = dir === 'asc' ? 'gt' : 'lt';
	const at = key === undefined ? null : new Date(String(key));
	const after = at && {
		OR: [{ createdAt: { [op]: at } }, { createdAt: at, [idField]: { [op]: id } }],
	};
	return {
		where: { ...where, AND: (after ? [after] : []) as Where[] },
		orderBy: [{ createdAt: dir }, { [idField]: dir }] as [{ createdAt: typeof dir }, never],
		take: q.limit + 1,
	};
}

/** The page and its cursor, from the rows that `createdAtWindow` fetched. */
export function toDatePage<T extends { id: string; createdAt: Date }>(
	rows: T[],
	limit: number,
): Page<T> {
	const items = rows.slice(0, limit);
	const last = items.at(-1);
	const hasMore = rows.length > limit;
	return {
		items,
		nextCursor: hasMore && last ? encodeCursor(last.createdAt.toISOString(), last.id) : null,
	};
}
