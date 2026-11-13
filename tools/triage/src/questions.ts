import type { Suggestion } from '@tercero/db';
import type { Questions } from '@tercero/decisions';
import { categorySeeds, hideMemberOnly, parseAmenities } from '@tercero/shared';

/**
 * The typed questions asked of the System One model. Keep option sets small (< 20):
 * these models degrade with wide choice sets. Add a question here and read it in policy.ts.
 */
export function questionsFor(s: Suggestion): Questions {
	const base: Questions = {
		spam: {
			type: 'noul',
			instructions: 'Is this submission spam, advertising, or not about a real physical place?',
		},
		good_faith: {
			type: 'noul',
			instructions:
				'Does this look like a genuine attempt to describe a public gathering place (café, library, park, etc.)?',
		},
		quality: {
			type: 'score',
			instructions: 'How complete and useful is the information provided?',
			criteria: ['empty or nonsense', 'minimal', 'adequate', 'detailed'],
		},
	};
	if (s.type === 'NEW_PLACE') {
		base.category = {
			type: 'choice',
			instructions: 'Which category best fits this place?',
			criteria: Object.fromEntries(categorySeeds.map((c) => [c.slug, c.name])),
		};
	}
	if (s.type === 'REPORT_CLOSED') {
		base.credible = {
			type: 'noul',
			instructions:
				'Is the closure report specific and credible (mentions a reason, date, or observation)?',
		};
	}
	return base;
}

/** State is trimmed to the fields that matter; models have ~512-token budgets. */
export function stateFor(s: Suggestion) {
	const p = s.payload as Record<string, unknown>;
	return {
		type: s.type,
		name: p.name,
		category: p.categorySlug,
		description: typeof p.description === 'string' ? p.description.slice(0, 600) : undefined,
		address: p.address,
		website: p.website,
		// Members-only fields (the Wi-Fi password) never go to the outside decision endpoint.
		attributes: hideMemberOnly(parseAmenities(p.attributes)),
		reason: p.reason,
		note: s.note.slice(0, 300),
	};
}
