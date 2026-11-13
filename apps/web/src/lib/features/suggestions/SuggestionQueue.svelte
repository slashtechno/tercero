<script lang="ts">
// Pending suggestions with multi-select for bulk approve/reject. Opening one goes to its review page.
import { page } from '$app/state';
import { staffApi } from '$features/staff/api.ts';
import type { QueueItem } from '$lib/api/types.ts';
import { Button, EmptyState, toasts } from '$ui';
import SuggestionCard from './SuggestionCard.svelte';

let { items, onchanged }: { items: QueueItem[]; onchanged: () => void } = $props();
let selected = $state<string[]>([]);
let busy = $state(false);
// Only visible items count: a selection made under another community filter must not be acted on.
const chosen = $derived(selected.filter((id) => items.some((s) => s.id === id)));
const titleOf = (s: QueueItem) =>
	s.place?.name ?? (s.payload as { name?: string }).name ?? 'suggestion';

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
				? `${results.length - failed.length} done, ${failed.length} failed: ${failed[0]?.error}`
				: `${results.length} done`,
		);
		selected = [];
		onchanged();
	} finally {
		busy = false;
	}
}
</script>

{#if items.length === 0}
	<EmptyState title="Queue is empty" body="Nothing is waiting for review." />
{:else}
	{#if chosen.length}
		<div class="sticky top-2 z-10 mb-3 flex items-center justify-between gap-2 rounded-card border border-line bg-surface p-2 shadow-sm">
			<span class="px-2 text-sm">{chosen.length} selected</span>
			<div class="flex gap-2">
				<Button size="sm" variant="danger" loading={busy} onclick={() => bulk('REJECTED')}>Reject</Button>
				<Button size="sm" loading={busy} onclick={() => bulk('APPROVED')}>Approve</Button>
			</div>
		</div>
	{/if}
	<ul class="divide-y divide-line overflow-hidden rounded-card border border-line bg-surface">
		{#each items as s (s.id)}
			<li class="flex items-center">
				<label class="flex size-11 shrink-0 items-center justify-center">
					<input type="checkbox" class="size-5 accent-brand" aria-label="Select {titleOf(s)}" checked={selected.includes(s.id)} onchange={() => toggle(s.id)} />
				</label>
				<div class="min-w-0 flex-1"><SuggestionCard suggestion={s} href="/staff/suggestions/{s.id}{page.url.search}" /></div>
			</li>
		{/each}
	</ul>
{/if}
