/**
 * Suggestion type registry. Each type has a payload schema (see schemas/suggestion.ts) and an
 * "apply" implementation in packages/core/src/suggestions/apply.ts. Adding a type = add here,
 * add a payload schema, add an apply function, add a form in the web feature folder.
 */
export const suggestionTypes = ['NEW_PLACE', 'UPDATE_PLACE', 'REPORT_CLOSED'] as const;
export type SuggestionType = (typeof suggestionTypes)[number];

export const suggestionTypeLabels: Record<SuggestionType, string> = {
	NEW_PLACE: 'New place',
	UPDATE_PLACE: 'Update details',
	REPORT_CLOSED: 'Report closed',
};

export const suggestionStatuses = ['PENDING', 'APPROVED', 'REJECTED', 'WITHDRAWN'] as const;
export type SuggestionStatus = (typeof suggestionStatuses)[number];
