import { type PlacePatch, plainText } from '@tercero/shared';
import { changedLabels } from '$features/changes/field-labels.ts';
import { listText } from '$lib/format/text.ts';

/** A suggestion in a few words: "Changes hours and phone", "New place at 254 Nassau Street", "Closed: windows papered over". */
export function suggestionGist(s: { type: string; payload: unknown }): string {
	if (s.type === 'REPORT_CLOSED')
		return `Closed: ${plainText((s.payload as { reason?: string }).reason ?? '')}`;
	const place = s.payload as PlacePatch;
	if (s.type === 'NEW_PLACE') return place.address ? `New place at ${place.address}` : 'New place';
	return `Changes ${listText(
		changedLabels(place).map((label) => label.toLowerCase()),
		3,
	)}`;
}
