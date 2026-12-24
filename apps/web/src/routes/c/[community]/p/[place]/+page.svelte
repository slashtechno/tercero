<script lang="ts">
import { hasRole } from '@tercero/authz';
import { categoryOf, plainText } from '@tercero/shared';
import { invalidate } from '$app/navigation';
import { PUBLIC_WEB_ORIGIN } from '$env/static/public';
import ImageGallery from '$features/images/ImageGallery.svelte';
import ImageUploader from '$features/images/ImageUploader.svelte';
import Freshness from '$features/places/Freshness.svelte';
import { placeHref } from '$features/places/href.ts';
import PlaceActions from '$features/places/PlaceActions.svelte';
import PlaceInfo from '$features/places/PlaceInfo.svelte';
import { session } from '$lib/auth';
import { me } from '$lib/auth/me.svelte.ts';
import { placeJsonLd } from '$lib/seo/place-schema.ts';
import Seo from '$lib/seo/Seo.svelte';
import { absoluteUrl, pageTitle } from '$lib/seo/site.ts';
import { Button, Icon, PageHeader, PlaceTile } from '$ui';

const { data } = $props();
const place = $derived(data.place);
const category = $derived(categoryOf(place.categorySlug).name);
const base = $derived(`/c/${data.community.slug}`);
const path = $derived(placeHref({ ...place, community: data.community }));
// SSR and the first client fetch run before auth is known, so `favorited` is anonymous: refetch once auth settles.
let authAtLoad = session.status;
$effect(() => {
	const status = session.status;
	if (status === 'loading' || status === authAtLoad) return;
	const refetch = status === 'signed-in' || authAtLoad === 'signed-in';
	authAtLoad = status;
	if (refetch) invalidate('app:place');
});
const staff = $derived(hasRole(me.principal, 'MODERATOR'));
const summary = $derived(
	plainText(place.description) ||
		`${place.name}, a ${category.toLowerCase()} in ${data.community.name}`,
);
</script>

<Seo title={pageTitle(place.name, data.community.name)} description={summary} {path} image={place.images[0]} card="{path}/share.png" schema={placeJsonLd(place, absoluteUrl(PUBLIC_WEB_ORIGIN, path))} />

<PageHeader title={place.name} subtitle="{category}{place.address ? ` · ${place.address}` : ''}" back={base} backLabel={data.community.name}>
	{#snippet lead()}<PlaceTile category={place.categorySlug} size="lg" />{/snippet}
</PageHeader>

<ImageGallery images={place.images} />

<section class="mt-5 space-y-5">
	<PlaceActions {place} {path} />

	<PlaceInfo {place} suggestHref="{path}/suggest" />

	<Freshness placeId={place.id} verifiedAt={place.verifiedAt} recentCheckIns={place.recentCheckIns} />

	<div class="flex flex-wrap gap-2 border-t border-line pt-4">
		<ImageUploader placeId={place.id} alt={place.name} />
		<Button variant="secondary" size="sm" href="{path}/suggest"><Icon name="pencil" />{staff ? 'Edit' : 'Suggest a change'}</Button>
		{#if staff}<Button variant="secondary" size="sm" href="/staff/places/{place.id}"><Icon name="settings" />Manage</Button>{/if}
	</div>
</section>
