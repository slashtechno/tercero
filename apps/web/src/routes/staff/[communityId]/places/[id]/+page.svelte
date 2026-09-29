<script lang="ts">
import type { Amenities } from '@tercero/shared';
import { page } from '$app/state';
import PlaceForm from '$features/places/PlaceForm.svelte';
import { api, unwrap } from '$lib/api/client.ts';
import type { Category, StaffPlace, Tag } from '$lib/api/types.ts';
import { Button, PageHeader, Spinner, toasts } from '$ui';
import { staffFor } from '../../queue.svelte.ts';

const communityId = $derived(page.params.communityId ?? '');
const id = $derived(page.params.id ?? '');
const staff = $derived(staffFor(communityId));

let place = $state<StaffPlace | null>(null);
let categories = $state<Category[]>([]);
let tags = $state<Tag[]>([]);

$effect(() => {
	Promise.all([
		staff.place(id),
		unwrap(api.public.categories.$get()),
		unwrap(api.public.tags.$get()),
	]).then(([p, c, t]) => {
		place = p;
		categories = c;
		tags = t;
	});
});

async function save(patch: Record<string, unknown>) {
	place = await staff.patchPlace(id, patch);
	toasts.push('success', 'Saved');
}
async function setStatus(status: 'PUBLISHED' | 'ARCHIVED' | 'CLOSED') {
	await staff.setStatus(id, status);
	place = await staff.place(id);
	toasts.push('success', `Marked ${status.toLowerCase()}`);
}
</script>

<PageHeader title={place?.name ?? 'Edit place'} subtitle={place ? `Status: ${place.status.toLowerCase()}` : undefined} back="/staff/{communityId}">
	{#snippet actions()}
		{#if place}
			{#if place.status !== 'PUBLISHED'}<Button size="sm" variant="secondary" onclick={() => setStatus('PUBLISHED')}>Publish</Button>{/if}
			{#if place.status !== 'ARCHIVED'}<Button size="sm" variant="danger" onclick={() => setStatus('ARCHIVED')}>Archive</Button>{/if}
		{/if}
	{/snippet}
</PageHeader>

{#if !place}<Spinner />
{:else}
	<PlaceForm
		{categories}
		{tags}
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
		submitLabel="Save changes"
		onsubmit={save}
	/>
{/if}
