<script lang="ts">
import { hasRole } from '@tercero/authz';
import { type LatLng, nearestCommunity, type PlaceDetails } from '@tercero/shared';
import { untrack } from 'svelte';
import { goto } from '$app/navigation';
import { centreOf } from '$features/map/area.ts';
import { lastView } from '$features/map/last-view.ts';
import { placeHref } from '$features/places/href.ts';
import PlaceForm from '$features/places/PlaceForm.svelte';
import { staffApi } from '$features/staff/api.ts';
import { api, unwrap } from '$lib/api/client.ts';
import { SignInGate, session } from '$lib/auth';
import { me } from '$lib/auth/me.svelte.ts';
import { distanceText } from '$lib/format/distance.ts';
import { listText } from '$lib/format/text.ts';
import Seo from '$lib/seo/Seo.svelte';
import { pageTitle } from '$lib/seo/site.ts';
import { confirmAction, Field, Loading, PageHeader, Textarea, toasts } from '$ui';

const { data } = $props();
let note = $state('');

// The pin starts where the person was looking on the map, or in the middle of the city that a link names.
const start: LatLng = untrack(() => {
	const last = lastView.get();
	return data.city ?? (last ? centreOf(last) : data.communities[0]) ?? { lat: 0, lng: 0 };
});
let pin = $state.raw(start);
/** The pin decides the city. Null when it is outside all of them. */
const city = $derived.by(() => {
	const nearest = nearestCommunity(data.communities, pin);
	return nearest?.inside ? nearest.community : null;
});
const pinError = $derived(
	city
		? undefined
		: `We don't cover this area yet. Cities so far: ${listText(data.communities.slice(0, 5).map((c) => c.name))}.`,
);
// Moderators and admins publish at once. Everyone else sends a suggestion.
const publishNow = $derived(hasRole(me.principal, 'MODERATOR'));

/** Asks before adding a place that looks listed already. The check is a courtesy, so it never blocks when it fails. */
async function isNew(slug: string, details: PlaceDetails) {
	const { lat, lng } = details.location;
	const similar = await unwrap(
		api.public.communities[':communitySlug']['similar-places'].$get({
			param: { communitySlug: slug },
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
	if (!city || !(await isNew(city.slug, details))) return;
	if (publishNow) {
		const place = await staffApi.createPlace(city.id, details);
		toasts.push('success', 'Published');
		await goto(placeHref({ ...place, community: city }));
		return;
	}
	await unwrap(
		api.me.suggestions.$post({
			json: {
				type: 'NEW_PLACE',
				communityId: city.id,
				payload: details,
				note,
			},
		}),
	);
	toasts.push('success', "Sent. You'll hear in your inbox when a moderator has checked it.");
	await goto('/map');
}
</script>

<Seo title={pageTitle('Add a place')} noindex />

<PageHeader title="Add a place" subtitle={`${city ? `In ${city.name}. ` : ''}${publishNow ? 'It goes public at once.' : 'A moderator checks it before it goes public.'}`} back="/map" backLabel="Map" />

{#if session.status === 'loading' || me.loading}
	<Loading shape="form" />
{:else if !session.signedIn}
	<SignInGate reason="suggest" />
{:else}
	<PlaceForm categories={data.categories} tags={data.tags} defaultCenter={{ lat: start.lat, lng: start.lng }} timezone={city?.timezone ?? 'UTC'} onpin={(at) => (pin = at)} {pinError} submitLabel={publishNow ? "Publish place" : "Send for review"} onsubmit={submit}>
		{#if !publishNow}<Field label="Note for moderators (optional)"><Textarea bind:value={note} maxlength={500} placeholder="How do you know this place?" /></Field>{/if}
	</PlaceForm>
{/if}
