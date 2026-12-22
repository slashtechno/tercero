<script lang="ts">
import { hasRole } from '@tercero/authz';
import type { PlaceDetails } from '@tercero/shared';
import { goto } from '$app/navigation';
import PlaceForm from '$features/places/PlaceForm.svelte';
import { staffApi } from '$features/staff/api.ts';
import { api, unwrap } from '$lib/api/client.ts';
import { SignInGate, session } from '$lib/auth';
import { me } from '$lib/auth/me.svelte.ts';
import { distanceText } from '$lib/format/distance.ts';
import Seo from '$lib/seo/Seo.svelte';
import { pageTitle } from '$lib/seo/site.ts';
import { confirmAction, Field, Loading, PageHeader, Textarea, toasts } from '$ui';

const { data } = $props();
let note = $state('');
// Moderators and admins publish at once. Everyone else sends a suggestion.
const publishNow = $derived(hasRole(me.principal, 'MODERATOR'));

/** Asks before adding a place that looks listed already. The check is a courtesy, so it never blocks when it fails. */
async function isNew(details: PlaceDetails) {
	const { lat, lng } = details.location;
	const similar = await unwrap(
		api.public.communities[':communitySlug']['similar-places'].$get({
			param: { communitySlug: data.community.slug },
			query: { name: details.name, lat: String(lat), lng: String(lng) },
		}),
	).catch(() => []);
	const [closest] = similar;
	if (!closest) return true;
	return confirmAction({
		title: `Is this ${closest.name}?`,
		body: `${closest.name} is already on the map, ${distanceText(closest.distanceKm)} from your pin.`,
		action: 'No, add mine',
	});
}

async function submit(details: PlaceDetails) {
	if (!(await isNew(details))) return;
	if (publishNow) {
		const place = await staffApi.createPlace(data.community.id, details);
		toasts.push('success', 'Published');
		await goto(`/c/${data.community.slug}/p/${place.slug}`);
		return;
	}
	await unwrap(
		api.me.suggestions.$post({
			json: {
				type: 'NEW_PLACE',
				communityId: data.community.id,
				payload: details,
				note,
			},
		}),
	);
	toasts.push('success', "Sent. You'll hear in your inbox when a moderator has checked it.");
	await goto(`/c/${data.community.slug}`);
}
</script>

<Seo title={pageTitle('Suggest a place', data.community.name)} noindex />

<PageHeader title="Add a place" subtitle={publishNow ? `In ${data.community.name}. It goes public at once.` : `In ${data.community.name}. A moderator checks it before it goes public.`} back="/c/{data.community.slug}" />

{#if session.status === 'loading' || me.loading}
	<Loading shape="form" />
{:else if !session.signedIn}
	<SignInGate reason="suggest" />
{:else}
	<PlaceForm categories={data.categories} tags={data.tags} defaultCenter={{ lat: data.community.lat, lng: data.community.lng }} timezone={data.community.timezone} submitLabel={publishNow ? "Publish place" : "Send for review"} onsubmit={submit}>
		{#if !publishNow}<Field label="Note for moderators (optional)"><Textarea bind:value={note} maxlength={500} placeholder="How do you know this place?" /></Field>{/if}
	</PlaceForm>
{/if}
