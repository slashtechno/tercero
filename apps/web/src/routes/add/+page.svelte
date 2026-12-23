<script lang="ts">
import { hasRole } from '@tercero/authz';
import { communityAt, type LatLng, type PlaceDetails } from '@tercero/shared';
import { untrack } from 'svelte';
import { goto } from '$app/navigation';
import AskForCity from '$features/communities/AskForCity.svelte';
import { placeHref } from '$features/places/href.ts';
import PlaceForm from '$features/places/PlaceForm.svelte';
import { staffApi } from '$features/staff/api.ts';
import { sendSuggestion } from '$features/suggestions/send.ts';
import { api, unwrap } from '$lib/api/client.ts';
import { RequireRole } from '$lib/auth';
import { me } from '$lib/auth/me.svelte.ts';
import { distanceText } from '$lib/format/distance.ts';
import { listText } from '$lib/format/text.ts';
import Seo from '$lib/seo/Seo.svelte';
import { pageTitle } from '$lib/seo/site.ts';
import { confirmAction, Field, MarkdownInput, Note, PageHeader, TextLink, toasts } from '$ui';

const { data } = $props();
let note = $state('');

// The pin starts in the middle of the city.
const start: LatLng = untrack(() => data.city);
let pin = $state.raw(start);
/** The pin decides the city. Null when it is outside all of them. */
const city = $derived(communityAt(data.communities, pin));
const pinError = $derived(
	city
		? undefined
		: `We don't cover this area yet. Cities so far: ${listText(
				data.communities.map((c) => c.name),
				5,
			)}.`,
);
const canPublish = $derived(hasRole(me.principal, 'MODERATOR'));

type Similar = { id: string; distanceKm: number; name: string } & Parameters<typeof placeHref>[0];
/** Places near the pin with a similar name. The check is a courtesy, so a failure counts as none. */
const findSimilar = (name: string, { lat, lng }: LatLng): Promise<Similar[]> =>
	unwrap(
		api.public.places.similar.$get({
			query: { name, lat: String(lat), lng: String(lng) },
		}),
	).catch(() => []);

let name = $state('');
/** The listed place that this one may be. Looked up while the form is filled in, before more work goes into it. */
let listed = $state.raw<Similar>();
$effect(() => {
	const [text, at] = [name.trim(), pin];
	listed = undefined;
	if (text.length < 2) return;
	let stale = false;
	const timer = setTimeout(async () => {
		const [closest] = await findSimilar(text, at);
		if (!stale) listed = closest;
	}, 500);
	return () => {
		stale = true;
		clearTimeout(timer);
	};
});

/** Asks before adding a place that looks listed already, unless the form has said so. */
async function isNew(details: PlaceDetails) {
	const [closest] = await findSimilar(details.name, details.location);
	if (!closest || closest.id === listed?.id) return true;
	return confirmAction({
		title: `Is this ${closest.name}?`,
		body: `${closest.name} is already on the map, ${distanceText(closest.distanceKm)} from your pin.`,
		action: 'No, add mine',
	});
}

async function publish(details: PlaceDetails) {
	if (!(await isNew(details))) return;
	const place = await staffApi.createPlace(details);
	toasts.push('success', 'Published');
	await goto(placeHref(place));
}
async function suggest(details: PlaceDetails) {
	if (!city || !(await isNew(details))) return;
	await sendSuggestion({ type: 'NEW_PLACE', payload: details, note });
	await goto(`/c/${city.slug}`);
}
</script>

<Seo title={pageTitle('Add a place')} noindex />

<PageHeader title="Add a place" subtitle={`${city ? `In ${city.name}. ` : ''}${canPublish ? 'Publish it now, or send it for review.' : 'A moderator checks it before it goes public.'}`} back="/c/{data.city.slug}" backLabel={data.city.name} />

<RequireRole role="MEMBER" reason="suggest">
	<PlaceForm defaultCenter={{ lat: start.lat, lng: start.lng }} timezone={city?.timezone ?? 'UTC'} onidentity={(text, at) => { name = text; pin = at; }} {pinError} submitLabel={canPublish ? 'Publish place' : 'Send for review'} onsubmit={canPublish ? publish : suggest} onsuggest={canPublish ? suggest : undefined}>
		{#snippet notice()}
			{#if !city}<Note><AskForCity question="Want it added?" /></Note>{/if}
			{#if listed}<Note>Already on the map, {distanceText(listed.distanceKm)} from your pin: <TextLink href={placeHref(listed)} target="_blank">{listed.name}</TextLink>. If yours is a different place, carry on.</Note>{/if}
		{/snippet}
		{#if !canPublish}<Field label="Note for moderators (optional)"><MarkdownInput bind:value={note} maxlength={500} placeholder="How do you know this place?" /></Field>{/if}
	</PlaceForm>
</RequireRole>
