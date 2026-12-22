import type { SuggestionInput } from '@tercero/shared';
import { api, unwrap } from '$lib/api/client.ts';
import { toasts } from '$ui';

/** Sends a suggestion to the review queue. It waits there whoever sends it, moderators too. */
export async function sendSuggestion(json: SuggestionInput) {
	await unwrap(api.me.suggestions.$post({ json }));
	toasts.push('success', 'Sent for review');
}
