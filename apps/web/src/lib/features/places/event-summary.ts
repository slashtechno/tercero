type Detail = {
	from?: string;
	to?: string;
	role?: 'source' | 'target';
	otherName?: string;
};

/** One line for a place event (`PlaceEvent`), used in a place's history and on a person's page. */
export function eventSummary(e: {
	kind: 'CREATED' | 'UPDATED' | 'STATUS_CHANGED' | 'MERGED';
	detail: unknown;
}): string {
	const d = e.detail as Detail;
	switch (e.kind) {
		case 'CREATED':
			return 'Added';
		case 'UPDATED':
			return 'Details changed';
		case 'STATUS_CHANGED':
			return `Status ${d.from?.toLowerCase()} → ${d.to?.toLowerCase()}`;
		case 'MERGED':
			return d.role === 'source'
				? `Merged into “${d.otherName}”`
				: `“${d.otherName}” merged into this`;
	}
}
