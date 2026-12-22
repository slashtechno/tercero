<script lang="ts">
import type { PlaceDetails, PlacePatch } from '@tercero/shared';
import { goto } from '$app/navigation';
import { page } from '$app/state';
import { toDetails } from '$features/places/details.ts';
import PlaceForm from '$features/places/PlaceForm.svelte';
import { api, unwrap } from '$lib/api/client.ts';
import { SignInGate, session } from '$lib/auth';
import { Busy } from '$lib/forms/busy.svelte.ts';
import Seo from '$lib/seo/Seo.svelte';
import { pageTitle } from '$lib/seo/site.ts';
import { Button, Field, PageHeader, Tabs, Textarea, toasts } from '$ui';

const { data } = $props();
const place = $derived(data.place);
const placeHref = $derived(`/c/${data.community.slug}/p/${place.slug}`);
let tab = $state('update');
let note = $state('');
let reason = $state('');
const busy = new Busy();

async function submitUpdate(_: PlaceDetails, payload: PlacePatch) {
	await unwrap(
		api.me.suggestions.$post({ json: { type: 'UPDATE_PLACE', placeId: place.id, payload, note } }),
	);
	toasts.push('success', "Sent. You'll hear in your inbox when a moderator has checked it.");
	await goto(placeHref);
}
async function submitClosed(e: SubmitEvent) {
	e.preventDefault();
	await busy.run(async () => {
		await unwrap(
			api.me.suggestions.$post({
				json: { type: 'REPORT_CLOSED', placeId: place.id, payload: { reason }, note: '' },
			}),
		);
		toasts.push('success', 'Sent. A moderator will check it. Thank you.');
		await goto(placeHref);
	});
}
</script>

<Seo title={pageTitle('Suggest a change', place.name)} noindex />

<PageHeader title="Suggest a change" subtitle={place.name} back={placeHref} />

{#if !session.signedIn}
	<SignInGate reason="suggest" />
{:else}
	<Tabs tabs={[{ key: 'update', label: 'Update details' }, { key: 'closed', label: 'Report closed' }]} bind:active={tab}>
	<!-- Both forms stay mounted so switching tabs keeps what was typed. -->
	<div class:hidden={tab !== 'update'}>
		<PlaceForm
			categories={data.categories}
			tags={data.tags}
			baseline={toDetails(place)}
			focus={page.url.searchParams.get('focus') === 'location' ? 'location' : undefined}
			defaultCenter={{ lat: place.lat, lng: place.lng }}
			timezone={place.community.timezone}
			submitLabel="Send for review"
			onsubmit={submitUpdate}
		>
			<Field label="Note for moderators (optional)"><Textarea bind:value={note} maxlength={500} placeholder="Where did you see this? A photo, the website, a visit…" /></Field>
		</PlaceForm>
	</div>
	<form onsubmit={submitClosed} class="space-y-4" class:hidden={tab !== 'closed'}>
		<Field label="What happened?"><Textarea bind:value={reason} required minlength={3} maxlength={500} placeholder="Permanently closed, moved, became a private space…" /></Field>
		<Button type="submit" loading={busy.now} class="w-full">Report closed</Button>
	</form>
	</Tabs>
{/if}
