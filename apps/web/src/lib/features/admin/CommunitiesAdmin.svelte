<script lang="ts">
import type { CommunityInput } from '@tercero/shared';
import { goto } from '$app/navigation';
import { api, unwrap } from '$lib/api/client.ts';
import { Loaded } from '$lib/api/loaded.svelte.ts';
import type { AdminCommunity } from '$lib/api/types.ts';
import { plural } from '$lib/format/text.ts';
import {
	Badge,
	Button,
	Card,
	confirmAction,
	Icon,
	List,
	LoadedView,
	Menu,
	TextLink,
	toasts,
} from '$ui';
import CityRequests from './CityRequests.svelte';
import CommunityForm from './CommunityForm.svelte';

// Admin → Cities: what waits in each one, and what its places are missing.
const communities = new Loaded(() => unwrap(api.admin.communities.$get()));
$effect(() => {
	communities.reload();
});
let editing = $state<string | null>(null);
/** What the form for a new city starts with. Null while it is closed. */
let creating = $state.raw<Partial<CommunityInput> | null>(null);
function open(start: Partial<CommunityInput>) {
	creating = start;
	scrollTo({ top: 0 });
}

/** Says when a save moved places, so nobody has to look for them. */
const done = (text: string, moved: number) =>
	toasts.push('success', moved ? `${text}. ${plural(moved, 'place')} changed city.` : text);

async function create(input: CommunityInput) {
	const { moved } = await unwrap(api.admin.communities.$post({ json: input }));
	done('City added', moved);
	creating = null;
	await communities.reload();
}
async function update(id: string, input: CommunityInput) {
	const { moved } = await unwrap(
		api.admin.communities[':id'].$patch({ param: { id }, json: input }),
	);
	done('Saved', moved);
	editing = null;
	await communities.reload();
}
async function remove({ id, name }: AdminCommunity) {
	const yes = await confirmAction({
		title: `Delete ${name}?`,
		body: "Its places and waiting suggestions move to the cities whose area covers them. If any would have no city, nothing is deleted. New places that were suggested here and turned down or withdrawn are deleted. You can't undo it.",
		action: 'Delete',
		tone: 'danger',
	});
	if (!yes) return;
	await unwrap(api.admin.communities[':id'].$delete({ param: { id } }));
	toasts.push('success', 'City deleted');
	await communities.reload();
}
/** What is missing from the published places, worst first. Fixing these makes the city more useful. */
const gaps = (c: AdminCommunity) =>
	[
		{ n: c.gaps.noHours, text: 'without hours' },
		{ n: c.gaps.noAddress, text: 'without an address' },
		{ n: c.gaps.notConfirmed, text: 'not confirmed in a year' },
	]
		.filter((g) => g.n > 0)
		.sort((a, b) => b.n - a.n)
		.map((g) => `${g.n} ${g.text}`)
		.join(' · ');
// Cities with work waiting come first.
const byWaiting = (list: AdminCommunity[]) =>
	list.toSorted((a, b) => b._count.suggestions - a._count.suggestions);
const toInput = (c: AdminCommunity): CommunityInput => ({
	name: c.name,
	description: c.description,
	center: { lat: c.lat, lng: c.lng },
	radiusKm: c.radiusKm,
	timezone: c.timezone,
});
</script>

{#if creating}
	{#key creating}<Card class="mb-4"><CommunityForm initial={creating} submitLabel="Add city" onsubmit={create} oncancel={() => (creating = null)} /></Card>{/key}
{/if}
<LoadedView of={communities} errorTitle="Couldn't load cities">
{#snippet children(list)}
<div class="mb-2 flex items-center justify-between gap-2">
	<h2 class="text-sm text-ink-muted">{plural(list.length, 'city', 'cities')}</h2>
	{#if !creating}<Button size="sm" variant="secondary" onclick={() => open({})}><Icon name="plus" />Add a city</Button>{/if}
</div>
<List>
	{#each byWaiting(list) as c (c.id)}
		{@const removed = c._count.places - c.published}
		<li class="px-3 py-2.5 text-sm">
			<div class="flex items-start justify-between gap-3">
				<div class="min-w-0 space-y-0.5">
					<p class="flex flex-wrap items-center gap-x-2 font-medium">{c.name}{#if c._count.suggestions}<a href="/staff?communityId={c.id}"><Badge tone="warn">{plural(c._count.suggestions, 'suggestion')} waiting</Badge></a>{/if}</p>
					<p class="text-ink-muted"><TextLink href="/staff?tab=places&communityId={c.id}">{plural(c.published, 'place')}</TextLink>{#if removed}{' '}and {removed} removed{/if}</p>
					{#if gaps(c)}<p class="text-ink-muted">{gaps(c)}</p>{/if}
				</div>
				<Menu
					label="Edit"
					items={[
						{ label: 'Edit details', onselect: () => (editing = editing === c.id ? null : c.id) },
						{ label: 'View page', onselect: () => goto(`/c/${c.slug}`) },
						{ label: 'Delete…', onselect: () => remove(c), tone: 'danger' as const },
					]}
				/>
			</div>
			{#if editing === c.id}
				<div class="mt-3 border-t border-line pt-3"><CommunityForm initial={toInput(c)} submitLabel="Save" onsubmit={(input) => update(c.id, input)} oncancel={() => (editing = null)} /></div>
			{/if}
		</li>
	{/each}
</List>
<CityRequests cities={list} onadd={open} />
{/snippet}
</LoadedView>
