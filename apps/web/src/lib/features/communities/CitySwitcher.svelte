<script lang="ts">
// The name of the city on screen. Tapping it opens the list of cities, and what this one is about.
import type { Community } from '$lib/api/types.ts';
import { Icon, Sheet, TextLink } from '$ui';
import CityList from './CityList.svelte';

let {
	community,
	communities,
	class: cls = '',
}: {
	community: { slug: string; name: string };
	communities: Community[];
	class?: string;
} = $props();
let open = $state(false);
</script>

<button type="button" onclick={() => (open = true)} aria-haspopup="dialog" title="Change city" class="inline-flex min-h-11 min-w-0 items-center gap-1 font-semibold {cls}">
	<span class="truncate">{community.name}</span><Icon name="chevron-down" class="size-4 shrink-0 text-ink-muted" />
</button>

<Sheet bind:open title="Change city">
	<CityList {communities} current={community.slug} onpick={() => (open = false)} />
	<p class="mt-4 text-center text-sm"><TextLink href="/c/{community.slug}/about">About {community.name} and recent changes</TextLink></p>
</Sheet>
