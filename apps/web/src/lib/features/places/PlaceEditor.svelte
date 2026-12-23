<script lang="ts">
// The form to change a listed place. A moderator saves the change or sends it for review. Everyone else sends it.
import { hasRole } from '@tercero/authz';
import type { PlaceDetails, PlacePatch } from '@tercero/shared';
import { staffApi } from '$features/staff/api.ts';
import { sendSuggestion } from '$features/suggestions/send.ts';
import { me } from '$lib/auth/me.svelte.ts';
import { Field, MarkdownInput, toasts } from '$ui';
import { toDetails } from './details.ts';
import PlaceForm from './PlaceForm.svelte';

let {
	place,
	ondone,
}: {
	place: Parameters<typeof toDetails>[0] & { id: string; community: { timezone: string } };
	/** Runs after the change is saved or sent. `saved` is the place after a save: a new name gives it a new address. */
	ondone: (saved?: Awaited<ReturnType<typeof staffApi.patchPlace>>) => Promise<void>;
} = $props();

const canSave = $derived(hasRole(me.principal, 'MODERATOR'));
let note = $state('');

async function save(_: PlaceDetails, change: PlacePatch) {
	const saved = await staffApi.patchPlace(place.id, change);
	toasts.push('success', 'Saved');
	await ondone(saved);
}
async function suggest(_: PlaceDetails, payload: PlacePatch) {
	await sendSuggestion({ type: 'UPDATE_PLACE', placeId: place.id, payload, note });
	await ondone();
}
</script>

<PlaceForm
	baseline={toDetails(place)}
	defaultCenter={{ lat: place.lat, lng: place.lng }}
	timezone={place.community.timezone}
	submitLabel={canSave ? 'Save changes' : 'Send for review'}
	onsubmit={canSave ? save : suggest}
	onsuggest={canSave ? suggest : undefined}
>
	{#if !canSave}<Field label="Note for moderators (optional)"><MarkdownInput bind:value={note} maxlength={500} placeholder="Where did you see this? A photo, the website, a visit…" /></Field>{/if}
</PlaceForm>
