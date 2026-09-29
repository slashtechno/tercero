import type { Page } from '@tercero/shared';

/**
 * Cursor pagination helper: fetch `limit + 1` rows with a stable order that ends in `id`
 * (each query picks its own, e.g. name asc, id asc), return `limit` and the cursor of the extra one.
 * Cursor = the last item's id, so the same ordering must be used for every page.
 */
export function toPage<T extends { id: string }>(rows: T[], limit: number): Page<T> {
	const hasMore = rows.length > limit;
	const items = hasMore ? rows.slice(0, limit) : rows;
	return { items, nextCursor: hasMore ? (items.at(-1)?.id ?? null) : null };
}

export function cursorArgs(cursor: string | undefined, limit: number) {
	return {
		take: limit + 1,
		...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
	};
}
