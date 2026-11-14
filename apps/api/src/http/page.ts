import type { Page } from '@tercero/shared';

/** The wire shape of every list: `{ items, nextCursor }`. `map` turns each row into what the client should see. */
export function jsonPage<T, R = T>(page: Page<T>, map?: (row: T) => R): Page<R> {
	return {
		items: map ? page.items.map(map) : (page.items as unknown as R[]),
		nextCursor: page.nextCursor,
	};
}
