import type { StaffSuggestion } from '$lib/api/types.ts';
import { distanceText } from '$lib/format/distance.ts';
import { timeAgo } from '$lib/format/time.ts';

type Check = StaffSuggestion['checks'][number];
type Line = { text: string; link?: { href: string; label: string } };

/** One sentence per check from `suggestionChecks` (packages/core), with where to look. */
export function checkText(c: Check): Line {
	switch (c.kind) {
		case 'listed':
			return {
				text: `Looks like a place that is already listed, ${distanceText(c.distanceKm)} from this pin.`,
				link: { href: `/staff/places/${c.placeId}`, label: c.name },
			};
		case 'also_suggested':
			return {
				text: 'Another suggestion about the same place is waiting.',
				link: { href: `/staff/suggestions/${c.suggestionId}`, label: 'Compare' },
			};
		case 'no_address':
			return { text: 'No address. Choose “Edit first” to look it up from the pin.' };
		case 'link_in_description':
			return { text: 'The description contains a link.' };
		case 'changed_since':
			return { text: `The place was edited ${timeAgo(c.at)}, after this was sent.` };
		case 'moved_far':
			return { text: `Moves the pin ${distanceText(c.distanceKm)}. Is it still the same place?` };
		case 'already_closed':
			return { text: 'The place is already marked closed.' };
		case 'recent_check_in':
			return { text: `Someone confirmed this place ${timeAgo(c.at)}.` };
	}
}
