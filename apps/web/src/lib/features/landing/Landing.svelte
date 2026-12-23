<script lang="ts">
// The page at `/` (for anyone not signed in) and `/about` (for everyone): what the app is for, which city to open, and the places that people confirmed last, to show what is in it.
import { brand } from '@tercero/shared';
import { invalidateAll } from '$app/navigation';
import CityChooser from '$features/communities/CityChooser.svelte';
import { nearMe } from '$features/map/near-me.svelte.ts';
import { placeHref } from '$features/places/href.ts';
import PlaceCard from '$features/places/PlaceCard.svelte';
import BrandLink from '$features/shell/BrandLink.svelte';
import type { Community, PlaceSummary } from '$lib/api/types.ts';
import { Busy } from '$lib/forms/busy.svelte.ts';
import Seo from '$lib/seo/Seo.svelte';
import { Button, EmptyState, Icon, List } from '$ui';
import RollingWords from './RollingWords.svelte';

const { communities, places }: { communities: Community[] | null; places: PlaceSummary[] } =
	$props();
const retrying = new Busy();
const locating = new Busy();
const locate = () => locating.run(() => nearMe(communities ?? []));
</script>

<!-- Both addresses show this page. Search engines keep `/`. -->
<Seo path="/" />

<div class="grid grid-cols-1 items-start gap-10 py-6 md:grid-cols-2 md:gap-16 md:py-16">
	<div>
		<!-- The bar at the bottom of a phone has no room for the name. -->
		<BrandLink class="mb-8 flex md:hidden" />
		<h1 class="text-balance text-3xl font-semibold leading-tight tracking-tight sm:text-5xl">{brand.tagline}</h1>
		<p class="mt-4 max-w-prose text-ink-muted sm:text-lg">Somewhere to spend time that isn't home or work: a café, a library, a park.</p>
		<p class="mt-3 text-ink-muted sm:text-lg">Perhaps one with <span class="font-medium text-brand-ink"><RollingWords words={['Wi-Fi', 'plenty of seats', 'power outlets', 'live music', 'natural light', 'easy parking']} end="?" /></span></p>

		<div class="mt-8">
			{#if !communities}
				<EmptyState title="Couldn't load the cities" body="Try again in a moment."><Button loading={retrying.now} onclick={() => retrying.run(invalidateAll)}>Retry</Button></EmptyState>
			{:else if communities.length === 0}
				<EmptyState title="No cities yet" />
			{:else}
				<section class="space-y-3">
					<h2 class="font-medium">Where are you looking?</h2>
					<Button class="w-full" loading={locating.now} onclick={locate}><Icon name="locate" />Near me</Button>
					<CityChooser cities={communities} places={(c) => c._count.places} />
				</section>
			{/if}
		</div>
	</div>

	{#if places.length}
		<section class="space-y-3">
			<h2 class="font-medium">Recently confirmed places</h2>
			<List>{#each places as p (p.id)}<li><PlaceCard place={p} href={placeHref(p)} showCommunity /></li>{/each}</List>
		</section>
	{/if}
</div>
