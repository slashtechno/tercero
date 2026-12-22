<script lang="ts">
import { hasRole } from '@tercero/authz';
import { isWebUrl } from '@tercero/shared';
import { invalidate } from '$app/navigation';
import { PUBLIC_WEB_ORIGIN } from '$env/static/public';
import ImageGallery from '$features/images/ImageGallery.svelte';
import ImageUploader from '$features/images/ImageUploader.svelte';
import FactList from '$features/places/FactList.svelte';
import FavoriteButton from '$features/places/FavoriteButton.svelte';
import Freshness from '$features/places/Freshness.svelte';
import HoursList from '$features/places/HoursList.svelte';
import LocationMap from '$features/places/LocationMap.svelte';
import PlaceActions from '$features/places/PlaceActions.svelte';
import { SignInPrompt, session } from '$lib/auth';
import { me } from '$lib/auth/me.svelte.ts';
import { placeJsonLd } from '$lib/seo/place-schema.ts';
import Seo from '$lib/seo/Seo.svelte';
import { absoluteUrl, pageTitle } from '$lib/seo/site.ts';
import { Badge, Button, Icon, PageHeader, PlaceTile, TextLink } from '$ui';

const { data } = $props();
const place = $derived(data.place);
const base = $derived(`/c/${data.community.slug}`);
const path = $derived(`${base}/p/${place.slug}`);
// Only http(s) links are rendered: a stored `javascript:` URL must never become a clickable href.
const website = $derived(isWebUrl(place.website) ? place.website : '');
// SSR and the first client fetch run before auth is known, so `favorited` is anonymous: refetch once auth settles.
let authAtLoad = session.status;
$effect(() => {
	const status = session.status;
	if (status === 'loading' || status === authAtLoad) return;
	const refetch = status === 'signed-in' || authAtLoad === 'signed-in';
	authAtLoad = status;
	if (refetch) invalidate('app:place');
});
const summary = $derived(
	place.description ||
		`${place.name}, a ${place.category.name.toLowerCase()} in ${data.community.name}`,
);
</script>

<Seo title={pageTitle(place.name, data.community.name)} description={summary} {path} image={place.images[0]?.url} schema={placeJsonLd(place, absoluteUrl(PUBLIC_WEB_ORIGIN, path))} />

<PageHeader title={place.name} subtitle="{place.category.name}{place.address ? ` · ${place.address}` : ''}" back={base}>
	{#snippet lead()}<PlaceTile category={place.category} size="lg" />{/snippet}
	{#snippet actions()}<FavoriteButton placeId={place.id} favorited={place.favorited} />{/snippet}
</PageHeader>

{#if place.status === 'CLOSED'}<div class="mb-3"><Badge tone="danger">Reported closed</Badge></div>{/if}

<ImageGallery images={place.images} />

<section class="mt-5 space-y-5">
	<PlaceActions {place} {path} />

	{#if place.description}<p class="text-[15px] leading-relaxed">{place.description}</p>{/if}

	{#if place.tags.length}
		<div class="flex flex-wrap gap-2">
			{#each place.tags as t (t.slug)}<Badge tone="brand">{t.name}</Badge>{/each}
		</div>
	{/if}

	<HoursList hours={place.hours} timezone={place.community.timezone} openNow={place.openNow} suggestHref="{path}/suggest" />

	<FactList facts={place.attributes} suggestHref="{path}/suggest" />

	<LocationMap at={{ lat: place.lat, lng: place.lng }} category={place.category} label="Map of {place.name}" />

	{#if website || place.phone}
		<div class="flex flex-wrap gap-x-5 text-sm">
			{#if website}<TextLink class="inline-flex min-h-11 items-center" href={website} rel="noopener noreferrer" target="_blank">Website</TextLink>{/if}
			{#if place.phone}<TextLink class="inline-flex min-h-11 items-center" href="tel:{place.phone}">{place.phone}</TextLink>{/if}
		</div>
	{/if}

	<Freshness placeId={place.id} verifiedAt={place.verifiedAt} recentCheckIns={place.recentCheckIns} />

	<div class="flex flex-wrap gap-2 border-t border-line pt-4">
		{#if hasRole(me.principal, 'MODERATOR')}<Button variant="secondary" size="sm" href="/staff/places/{place.id}"><Icon name="wrench" />Edit as staff</Button>{/if}
		{#if session.signedIn}
			<ImageUploader placeId={place.id} alt={place.name} />
			<Button variant="secondary" size="sm" href="{path}/suggest"><Icon name="plus" />Suggest an update</Button>
			<Button variant="ghost" size="sm" href="{path}/suggest?focus=location"><Icon name="flag" />Wrong location?</Button>
		{:else}
			<SignInPrompt action="add photos or updates" />
		{/if}
	</div>
</section>
