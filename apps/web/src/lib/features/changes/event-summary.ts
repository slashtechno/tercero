import type { PlacePatch } from '@tercero/shared';
import type { PlaceChange } from '$lib/api/types.ts';
import { listText } from '$lib/format/text.ts';
import { changedLabels } from './field-labels.ts';

type Detail = {
	after?: PlacePatch;
	from?: string;
	to?: string;
	role?: 'source' | 'target';
	otherName?: string;
};

/** At most this many field names in a summary; the rest are counted. */
const NAMED = 3;

function edited(after: PlacePatch | undefined) {
	const labels = changedLabels(after ?? {});
	if (!labels.length) return 'Edited';
	return `Edited ${listText(labels, NAMED)}`;
}

const statusText: Record<string, string> = {
	PUBLISHED: 'Published again',
	CLOSED: 'Marked closed',
	ARCHIVED: 'Archived',
};

/** What happened to a place, in a few words: "Edited Hours, Wi-Fi". */
export function eventSummary(e: Pick<PlaceChange, 'kind' | 'detail'>): string {
	const d = e.detail as Detail;
	switch (e.kind) {
		case 'CREATED':
			return 'Added';
		case 'UPDATED':
			return edited(d.after);
		case 'STATUS_CHANGED':
			return statusText[d.to ?? ''] ?? 'Status changed';
		case 'MERGED':
			return d.role === 'source'
				? `Merged into “${d.otherName}”`
				: `“${d.otherName}” was merged into this`;
	}
}
