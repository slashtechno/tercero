import type { Page } from '@tercero/shared';

/**
 * Cursor pagination helper: fetch `limit + 1` rows ordered by (createdAt desc, id desc),
 * return `limit` and the cursor of the extra one. Cursor = the last item's id.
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
