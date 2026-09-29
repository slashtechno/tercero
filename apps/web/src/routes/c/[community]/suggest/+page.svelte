<script lang="ts">
import type { PlaceDetails } from '@tercero/shared';
import { goto } from '$app/navigation';
import PlaceForm from '$features/places/PlaceForm.svelte';
import { api, unwrap } from '$lib/api/client.ts';
import { session } from '$lib/auth';
import { PageHeader, toasts } from '$ui';

const { data } = $props();

async function submit(details: Partial<PlaceDetails>) {
	await unwrap(
		api.me.suggestions.$post({
			json: {
				type: 'NEW_PLACE',
				communityId: data.community.id,
				payload: details as PlaceDetails,
				note: '',
			},
		}),
	);
	toasts.push('success', 'Thanks! A moderator will review your suggestion.');
	goto(`/c/${data.community.slug}`);
}
</script>

<PageHeader title="Suggest a place" subtitle="in {data.community.name}" back="/c/{data.community.slug}" />

{#if !session.signedIn}
	<p class="text-sm text-ink-muted">Please <a href="/sign-in" class="text-brand underline">sign in</a> to suggest a place.</p>
{:else}
	<PlaceForm categories={data.categories} tags={data.tags} defaultCenter={{ lat: data.community.lat, lng: data.community.lng }} submitLabel="Submit for review" onsubmit={submit} />
{/if}
