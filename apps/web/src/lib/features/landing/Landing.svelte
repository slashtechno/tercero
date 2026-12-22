<script lang="ts">
// The first page for a new visitor, and for anyone whose city we do not know: what the app is for, and which city to open.

import { invalidateAll } from '$app/navigation';
import CityLink from '$features/communities/CityLink.svelte';
import { nearMe } from '$features/map/near-me.svelte.ts';
import AppFooter from '$features/shell/AppFooter.svelte';
import BrandLink from '$features/shell/BrandLink.svelte';
import type { Community } from '$lib/api/types.ts';
import { session } from '$lib/auth';
import { Busy } from '$lib/forms/busy.svelte.ts';
import Seo from '$lib/seo/Seo.svelte';
import { Button, EmptyState, Icon, List } from '$ui';

const { communities }: { communities: Community[] | null } = $props();
const retrying = new Busy();
const locating = new Busy();
const locate = () => locating.run(() => nearMe(communities ?? []));
</script>

<Seo path="/" />

<div class="mx-auto flex min-h-dvh max-w-5xl flex-col px-5">
	<header class="flex h-16 items-center justify-between">
		<BrandLink />
		<!-- Hidden (but still taking space) until we know who is here, so nothing flips or jumps. -->
		<div class={session.status === 'loading' ? 'invisible' : ''}>
			{#if session.signedIn}<Button href="/me" variant="ghost" size="sm">You</Button>{:else}<Button href="/sign-in" variant="ghost" size="sm">Sign in</Button>{/if}
		</div>
	</header>

	<main class="grid flex-1 content-center items-start gap-10 py-8 md:grid-cols-[1.1fr_1fr] md:gap-16 md:py-16">
		<div>
			<h1 class="text-balance text-3xl font-semibold leading-tight tracking-tight sm:text-5xl">Find a place to work, read or meet</h1>
			<p class="mt-4 max-w-prose text-ink-muted sm:text-lg">Cafés, libraries and parks where you can stay a while, with the hours, Wi-Fi and outlets. The people who go there keep it up to date.</p>
		</div>

		{#if !communities}
			<EmptyState title="Couldn't load the cities" body="Try again in a moment."><Button loading={retrying.now} onclick={() => retrying.run(invalidateAll)}>Retry</Button></EmptyState>
		{:else if communities.length === 0}
			<EmptyState title="No cities yet" />
		{:else}
			<section class="space-y-3">
				<h2 class="font-medium">Where are you looking?</h2>
				<Button class="w-full" loading={locating.now} onclick={locate}><Icon name="locate" />Near me</Button>
				<List>{#each communities as c (c.id)}<li><CityLink city={c} places={c._count.places} /></li>{/each}</List>
			</section>
		{/if}
	</main>

	<AppFooter about={false} />
</div>
