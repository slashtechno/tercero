<script lang="ts">
import { hasRole } from '@tercero/authz';
import { invalidate } from '$app/navigation';
import { PUBLIC_WEB_ORIGIN } from '$env/static/public';
import ImageGallery from '$features/images/ImageGallery.svelte';
import ImageUploader from '$features/images/ImageUploader.svelte';
import FavoriteButton from '$features/places/FavoriteButton.svelte';
import Freshness from '$features/places/Freshness.svelte';
import PlaceActions from '$features/places/PlaceActions.svelte';
import PlaceInfo from '$features/places/PlaceInfo.svelte';
import { session } from '$lib/auth';
import { me } from '$lib/auth/me.svelte.ts';
import { placeJsonLd } from '$lib/seo/place-schema.ts';
import Seo from '$lib/seo/Seo.svelte';
import { absoluteUrl, pageTitle } from '$lib/seo/site.ts';
import { Badge, Button, Icon, PageHeader, PlaceTile, TextLink } from '$ui';

const { data } = $props();
const place = $derived(data.place);
const base = $derived(`/c/${data.community.slug}`);
const path = $derived(`${base}/p/${place.slug}`);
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

<PageHeader title={place.name} subtitle="{place.category.name}{place.address ? ` · ${place.address}` : ''}" back="/map" backLabel="Map">
	{#snippet lead()}<PlaceTile icon={place.category.icon} size="lg" />{/snippet}
	{#snippet actions()}<FavoriteButton placeId={place.id} favorited={place.favorited} />{/snippet}
</PageHeader>

{#if place.status === 'CLOSED'}<div class="mb-3"><Badge tone="danger">Closed for good</Badge></div>{/if}

<ImageGallery images={place.images} />

<section class="mt-5 space-y-5">
	<PlaceActions {place} {path} />

	<PlaceInfo {place} suggestHref="{path}/suggest" />

	<p class="text-sm"><TextLink href={base}>More places in {data.community.name}</TextLink></p>

	<Freshness placeId={place.id} verifiedAt={place.verifiedAt} recentCheckIns={place.recentCheckIns} />

	<div class="flex flex-wrap gap-2 border-t border-line pt-4">
		{#if hasRole(me.principal, 'MODERATOR')}<Button variant="secondary" size="sm" href="/staff/places/{place.id}?tab=edit"><Icon name="wrench" />Edit as staff</Button>{/if}
		<ImageUploader placeId={place.id} alt={place.name} />
		<Button variant="secondary" size="sm" href="{path}/suggest"><Icon name="plus" />Suggest an update</Button>
		<Button variant="ghost" size="sm" href="{path}/suggest?focus=location"><Icon name="flag" />Wrong location?</Button>
	</div>
</section>
