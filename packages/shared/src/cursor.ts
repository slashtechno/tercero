/**
 * Pagination cursors are the last row's sort value plus its id, as JSON: "everything after this row".
 * They name a position in the ordering, not a row, so deleting or adding rows between two pages never
 * skips or repeats results. Clients treat them as opaque strings.
 */
export type CursorKey = string | number;

export function encodeCursor(key: CursorKey, id: string): string {
	return JSON.stringify([key, id]);
}

/** Null when the string is not a cursor this API produced. */
export function decodeCursor(cursor: string): [CursorKey, string] | null {
	try {
		const parsed: unknown = JSON.parse(cursor);
		if (!Array.isArray(parsed) || parsed.length !== 2) return null;
		const [key, id] = parsed;
		if (typeof id !== 'string') return null;
		if (typeof key === 'string' || (typeof key === 'number' && Number.isFinite(key)))
			return [key, id];
		return null;
	} catch {
		return null;
	}
}
