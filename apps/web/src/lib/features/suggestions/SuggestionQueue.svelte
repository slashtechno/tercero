<script lang="ts">
// Pending suggestions with multi-select for bulk approve/reject. Opening one goes to its review page.
import { page } from '$app/state';
import { staffApi } from '$features/staff/api.ts';
import { fromHere } from '$features/staff/back.ts';
import type { Paged } from '$lib/api/paged.svelte.ts';
import type { QueueItem } from '$lib/api/types.ts';
import { Button, PagedList, toasts } from '$ui';
import SuggestionCard from './SuggestionCard.svelte';
import { suggestionTitle } from './title.ts';

let { list, onchanged }: { list: Paged<QueueItem>; onchanged: () => void } = $props();
let selected = $state<string[]>([]);
let busy = $state(false);
// Only visible items count: a selection made under another community filter must not be acted on.
const chosen = $derived(selected.filter((id) => list.items.some((s) => s.id === id)));

const toggle = (id: string) =>
	(selected = selected.includes(id) ? selected.filter((s) => s !== id) : [...selected, id]);

async function bulk(decision: 'APPROVED' | 'REJECTED') {
	const verb = decision === 'APPROVED' ? 'Approve and apply' : 'Reject';
	if (!confirm(`${verb} ${chosen.length} suggestion(s)?`)) return;
	busy = true;
	try {
		const { results } = await staffApi.reviewBatch(chosen, decision);
		const failed = results.filter((r) => !r.ok);
		toasts.push(
			failed.length ? 'error' : 'success',
			failed.length
				? `${results.length - failed.length} done, ${failed.length} still waiting. ${[...new Set(failed.map((r) => r.error))].join(' ')}`
				: `${results.length} done`,
		);
		selected = [];
		onchanged();
	} finally {
		busy = false;
	}
}
</script>

	{#if chosen.length}
		<div class="sticky top-2 z-10 mb-3 flex items-center justify-between gap-2 rounded-card border border-line bg-surface p-2 shadow-sm">
			<span class="px-2 text-sm">{chosen.length} selected</span>
			<div class="flex gap-2">
				<Button size="sm" variant="danger" loading={busy} onclick={() => bulk('REJECTED')}>Reject</Button>
				<Button size="sm" loading={busy} onclick={() => bulk('APPROVED')}>Approve</Button>
			</div>
		</div>
	{/if}
<PagedList {list} divided empty={{ title: 'Queue is empty', body: 'Nothing is waiting for review.' }} errorTitle="Couldn't load suggestions">
	{#snippet row(s)}
		<div class="flex items-center">
			<label class="flex size-11 shrink-0 items-center justify-center">
				<input type="checkbox" class="size-5 accent-brand" aria-label="Select {suggestionTitle(s)}" checked={selected.includes(s.id)} onchange={() => toggle(s.id)} />
			</label>
			<div class="min-w-0 flex-1"><SuggestionCard suggestion={s} href="/staff/suggestions/{s.id}?{fromHere(page.url)}" /></div>
		</div>
	{/snippet}
</PagedList>
