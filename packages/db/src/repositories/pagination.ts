import { type CursorKey, decodeCursor, encodeCursor, type Page } from '@tercero/shared';

/**
 * Keyset pagination. Every list orders by one sort column and then `id`, both in the same direction:
 * fetch `limit + 1` rows, return `limit`, and let the cursor be the last returned row's (sort value, id).
 * `toPage` builds the page and its cursor; `keyset` builds the matching `where` for the next one.
 */
export function toPage<T extends { id: string }>(
	rows: T[],
	limit: number,
	keyOf: (row: T) => CursorKey,
): Page<T> {
	const hasMore = rows.length > limit;
	const items = hasMore ? rows.slice(0, limit) : rows;
	const last = items.at(-1);
	return { items, nextCursor: hasMore && last ? encodeCursor(keyOf(last), last.id) : null };
}

/** The key of a DateTime column as stored in a cursor, and back. */
export const dateKey = (d: Date) => d.toISOString();
const asDate = (key: CursorKey) => new Date(String(key));

/** One page of rows newest-first or oldest-first by `createdAt`: the cursor-aware `where`, `orderBy` and `take` for `findMany`. */
export function createdAtWindow<Where>(
	q: { cursor?: string; limit: number },
	dir: 'asc' | 'desc',
	where: Where,
	/** The tie-breaker column. Only a table without its own `id` (favorites) sets it. */
	idField = 'id',
) {
	return {
		where: {
			...where,
			AND: keyset<Where>(q.cursor, { field: 'createdAt', dir, date: true, idField }),
		},
		orderBy: [{ createdAt: dir }, { [idField]: dir }] as [{ createdAt: typeof dir }, never],
		take: q.limit + 1,
	};
}

/** `toPage` for rows that `createdAtWindow` fetched. */
export const toDatePage = <T extends { id: string; createdAt: Date }>(rows: T[], limit: number) =>
	toPage(rows, limit, (r) => dateKey(r.createdAt));

/**
 * Rows strictly after `cursor` in an order of (`field`, `idField`) in direction `dir`, as a list to spread
 * into `AND`. No cursor → no condition. The cursor row itself need not exist any more.
 */
export function keyset<Where>(
	cursor: string | undefined,
	opts: { field: string; dir: 'asc' | 'desc'; date?: boolean; idField?: string },
): Where[] {
	const decoded = cursor ? decodeCursor(cursor) : null;
	if (!decoded) return [];
	const [key, id] = decoded;
	const op = opts.dir === 'asc' ? 'gt' : 'lt';
	const value = opts.date ? asDate(key) : key;
	const idField = opts.idField ?? 'id';
	return [
		{
			OR: [{ [opts.field]: { [op]: value } }, { [opts.field]: value, [idField]: { [op]: id } }],
		} as Where,
	];
}
