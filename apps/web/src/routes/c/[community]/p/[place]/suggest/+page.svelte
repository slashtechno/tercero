<script lang="ts">
import type { Amenities } from '@tercero/shared';
import { goto } from '$app/navigation';
import PlaceForm from '$features/places/PlaceForm.svelte';
import { api, unwrap } from '$lib/api/client.ts';
import { session } from '$lib/auth';
import { Button, Field, PageHeader, Tabs, Textarea, toasts } from '$ui';

const { data } = $props();
const place = $derived(data.place);
let tab = $state('update');
let reason = $state('');
let busy = $state(false);

async function submitUpdate(payload: Record<string, unknown>) {
	await unwrap(
		api.me.suggestions.$post({
			json: { type: 'UPDATE_PLACE', placeId: place.id, payload, note: '' },
		}),
	);
	toasts.push('success', 'Thanks! Your update is in the review queue.');
	goto(`/c/${data.community.slug}/p/${place.slug}`);
}
async function submitClosed(e: SubmitEvent) {
	e.preventDefault();
	busy = true;
	try {
		await unwrap(
			api.me.suggestions.$post({
				json: { type: 'REPORT_CLOSED', placeId: place.id, payload: { reason }, note: '' },
			}),
		);
		toasts.push('success', 'Report received. Thank you.');
		goto(`/c/${data.community.slug}/p/${place.slug}`);
	} finally {
		busy = false;
	}
}
</script>

<PageHeader title="Suggest a change" subtitle={place.name} back="/c/{data.community.slug}/p/{place.slug}" />

{#if !session.signedIn}
	<p class="text-sm text-ink-muted">Please <a href="/sign-in" class="text-brand underline">sign in</a> to suggest changes.</p>
{:else}
	<Tabs tabs={[{ key: 'update', label: 'Update details' }, { key: 'closed', label: 'Report closed' }]} bind:active={tab} />
	{#if tab === 'update'}
		<PlaceForm
			categories={data.categories}
			tags={data.tags}
			partial
			initial={{
				name: place.name,
				categorySlug: place.category.slug,
				description: place.description,
				address: place.address,
				website: place.website,
				phone: place.phone,
				location: { lat: place.lat, lng: place.lng },
				attributes: place.attributes as Amenities,
				tagSlugs: place.tags.map((t) => t.slug),
			}}
			defaultCenter={{ lat: place.lat, lng: place.lng }}
			submitLabel="Submit update"
			onsubmit={submitUpdate}
		/>
	{:else}
		<form onsubmit={submitClosed} class="space-y-4">
			<Field label="What happened?"><Textarea bind:value={reason} required minlength={3} placeholder="Permanently closed, moved, became a private space…" /></Field>
			<Button type="submit" variant="danger" loading={busy} class="w-full">Report closed</Button>
		</form>
	{/if}
{/if}
