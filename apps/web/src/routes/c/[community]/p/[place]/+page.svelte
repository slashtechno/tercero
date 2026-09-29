<script lang="ts">
import type { Amenities } from '@tercero/shared';
import { invalidateAll } from '$app/navigation';
import ImageGallery from '$features/images/ImageGallery.svelte';
import ImageUploader from '$features/images/ImageUploader.svelte';
import AmenityList from '$features/places/AmenityList.svelte';
import FavoriteButton from '$features/places/FavoriteButton.svelte';
import Freshness from '$features/places/Freshness.svelte';
import HoursList from '$features/places/HoursList.svelte';
import PlaceActions from '$features/places/PlaceActions.svelte';
import { session } from '$lib/auth';
import { Badge, Button, Icon, PageHeader } from '$ui';

const { data } = $props();
const place = $derived(data.place);
const base = $derived(`/c/${data.community.slug}`);
const path = $derived(`${base}/p/${place.slug}`);
</script>

<svelte:head>
	<title>{place.name} · {data.community.name} · Tercero</title>
	<meta name="description" content={place.description || `${place.name}, a ${place.category.name.toLowerCase()} in ${data.community.name}`} />
</svelte:head>

<PageHeader title={place.name} subtitle="{place.category.name}{place.address ? ` · ${place.address}` : ''}" back={base}>
	{#snippet actions()}<FavoriteButton placeId={place.id} favorited={place.favorited} />{/snippet}
</PageHeader>

{#if place.status === 'CLOSED'}<div class="mb-3"><Badge tone="danger">Reported closed</Badge></div>{/if}

<ImageGallery images={place.images} />

<section class="mt-5 space-y-5">
	<PlaceActions {place} {path} suggestHref="{path}/suggest" />

	{#if place.description}<p class="text-[15px] leading-relaxed">{place.description}</p>{/if}

	{#if place.tags.length}
		<div class="flex flex-wrap gap-2">
			{#each place.tags as t (t.slug)}<Badge tone="brand">{t.name}</Badge>{/each}
		</div>
	{/if}

	<HoursList hours={place.hours} timezone={place.community.timezone} openNow={place.openNow} />

	<AmenityList attributes={place.attributes as Amenities} />

	{#if place.website || place.phone}
		<div class="flex flex-wrap gap-3 text-sm">
			{#if place.website}<a class="text-brand underline" href={place.website} rel="noopener" target="_blank">Website</a>{/if}
			{#if place.phone}<a class="text-brand underline" href="tel:{place.phone}">{place.phone}</a>{/if}
		</div>
	{/if}

	<Freshness placeId={place.id} verifiedAt={place.verifiedAt} recentCheckIns={place.recentCheckIns} />

	<div class="flex flex-wrap gap-2 border-t border-line pt-4">
		{#if session.signedIn}
			<ImageUploader placeId={place.id} onuploaded={invalidateAll} />
			<Button variant="secondary" size="sm" href="{path}/suggest"><Icon name="plus" />Suggest an update</Button>
		{:else}
			<Button variant="secondary" size="sm" href="/sign-in">Sign in to add photos or updates</Button>
		{/if}
	</div>
</section>
