<script lang="ts">
// Everything known about a place, to read. The public page and the staff page show the same thing.
import { isWebUrl, openStatus } from '@tercero/shared';
import type { StaffPlace } from '$lib/api/types.ts';
import { Badge, Markdown, TextLink } from '$ui';
import FactList from './FactList.svelte';
import { factRows } from './fact-rows.ts';
import HoursList from './HoursList.svelte';
import StillMap from './StillMap.svelte';

type Info = Pick<
	StaffPlace,
	'name' | 'description' | 'website' | 'phone' | 'hours' | 'attributes' | 'lat' | 'lng'
> & {
	tags: { slug: string; name: string }[];
	category: { slug: string; icon: string };
	community: { timezone: string };
};
let {
	place,
	suggestHref,
}: {
	place: Info;
	/** Where to add what is missing. Leave it out when the place can no longer change. */
	suggestHref?: string;
} = $props();
// Only http(s) links are rendered: a stored `javascript:` URL must never become a clickable href.
const website = $derived(isWebUrl(place.website) ? place.website : '');
const opening = $derived(openStatus(place.hours, new Date(), place.community.timezone));
</script>

{#if place.description}<div class="text-[15px] leading-relaxed"><Markdown text={place.description} /></div>{/if}

{#if place.tags.length}
	<div class="flex flex-wrap gap-2">
		{#each place.tags as t (t.slug)}<Badge tone="brand">{t.name}</Badge>{/each}
	</div>
{/if}

{#if place.hours || factRows(place.attributes).length}
	<HoursList hours={place.hours} timezone={place.community.timezone} {opening} {suggestHref} />
	<FactList facts={place.attributes} {suggestHref} />
{:else}
	<p class="text-sm text-ink-muted">Nobody has added the hours or details yet. {#if suggestHref}<TextLink href={suggestHref}>Add them</TextLink>{/if}</p>
{/if}

<StillMap at={{ lat: place.lat, lng: place.lng }} category={place.category} label="Map of {place.name}" />

{#if website || place.phone}
	<div class="flex flex-wrap gap-x-5 text-sm">
		{#if website}<TextLink class="inline-flex min-h-11 items-center" href={website} rel="noopener noreferrer" target="_blank">Website</TextLink>{/if}
		{#if place.phone}<TextLink class="inline-flex min-h-11 items-center" href="tel:{place.phone}">{place.phone}</TextLink>{/if}
	</div>
{/if}
