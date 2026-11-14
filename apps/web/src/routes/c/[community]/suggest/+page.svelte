<script lang="ts">
import type { PlaceDetails } from '@tercero/shared';
import { brand } from '@tercero/shared';
import { goto } from '$app/navigation';
import PlaceForm from '$features/places/PlaceForm.svelte';
import { api, unwrap } from '$lib/api/client.ts';
import { SignInPrompt, session } from '$lib/auth';
import { Field, PageHeader, Textarea, toasts } from '$ui';

const { data } = $props();
let note = $state('');

async function submit(details: Partial<PlaceDetails>) {
	await unwrap(
		api.me.suggestions.$post({
			json: {
				type: 'NEW_PLACE',
				communityId: data.community.id,
				payload: details as PlaceDetails,
				note,
			},
		}),
	);
	toasts.push('success', 'Thanks! A moderator will review your suggestion.');
	await goto(`/c/${data.community.slug}`);
}
</script>

<svelte:head><title>Suggest a place · {data.community.name} · {brand.name}</title></svelte:head>

<PageHeader title="Suggest a place" subtitle="in {data.community.name}" back="/c/{data.community.slug}" />

{#if !session.signedIn}
	<SignInPrompt action="suggest a place" />
{:else}
	<PlaceForm categories={data.categories} tags={data.tags} defaultCenter={{ lat: data.community.lat, lng: data.community.lng }} timezone={data.community.timezone} submitLabel="Submit for review" onsubmit={submit}>
		<Field label="Note for moderators (optional)"><Textarea bind:value={note} maxlength={500} placeholder="How do you know this place?" /></Field>
	</PlaceForm>
{/if}
