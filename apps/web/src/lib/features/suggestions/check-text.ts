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
				text: `${c.removed ? 'Looks like a place that was removed' : 'Possible duplicate'}, ${distanceText(c.distanceKm)} away:`,
				link: { href: `/staff/places/${c.placeId}`, label: c.name },
			};
		case 'also_suggested':
			return {
				text: 'Another waiting suggestion is about the same thing.',
				link: { href: `/staff/suggestions/${c.suggestionId}`, label: 'Open it' },
			};
		case 'no_address':
			return { text: 'No address. “Edit and approve” can look it up from the pin.' };
		case 'link_in_description':
			return { text: 'The description has a link in it. Is it an advert?' };
		case 'changed_since':
			return { text: `Someone changed the same thing ${timeAgo(c.at)}, after this was sent.` };
		case 'moved_far':
			return { text: `Moves the pin ${distanceText(c.distanceKm)}. Is it still the same place?` };
		case 'already_removed':
			return { text: 'The place is already removed.' };
		case 'recent_check_in':
			return { text: `Someone confirmed this place ${timeAgo(c.at)}.` };
	}
}
