/** What to call a suggestion: its place, else the name it proposes, else "Untitled". */
export function suggestionTitle(s: { place?: { name: string } | null; payload: unknown }): string {
	return s.place?.name ?? (s.payload as { name?: string }).name ?? 'Untitled';
}
