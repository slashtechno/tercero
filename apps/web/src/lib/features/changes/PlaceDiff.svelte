<script lang="ts">
// What a change does to a place, one row per field: old (struck out, red) and new (green). Without `before` it is a plain
// record, for a new place. Used by the review page and the change log.
import type { Category, Tag } from '$lib/api/types.ts';
import HoursDiff from './HoursDiff.svelte';
import PinDiff from './PinDiff.svelte';
import TextDiff from './TextDiff.svelte';
import { toChanges } from './to-changes.ts';
import ValueDiff from './ValueDiff.svelte';

let {
	before = null,
	after,
	categories,
	tags,
	category,
}: {
	before?: Record<string, unknown> | null;
	after: Record<string, unknown>;
	/** To show names; a stored change holds slugs. */
	categories: Category[];
	tags: Tag[];
	/** The place's category, for the pin on the map. */
	category?: { slug: string; icon: string };
} = $props();
const changes = $derived(toChanges(before, after, { categories, tags }));
</script>

{#if changes.length === 0}
	<p class="text-sm text-ink-muted">Nothing changes: the place already says this.</p>
{:else}
	<dl class="divide-y divide-line overflow-hidden rounded-card border border-line bg-surface text-sm">
		{#each changes as c (c.key)}
			<div class="grid gap-x-4 gap-y-1 px-3 py-2.5 sm:grid-cols-[9rem_1fr]">
				<dt class="text-ink-muted">{c.label}</dt>
				<dd class="min-w-0 break-words">
					{#if c.kind === 'hours'}<HoursDiff before={c.before} after={c.after} />
					{:else if c.kind === 'pin'}<PinDiff before={c.before} after={c.after} {category} />
					{:else if c.kind === 'text'}<TextDiff before={c.before} after={c.after} />
					{:else if c.kind === 'set'}
						<span class="flex flex-wrap gap-1.5">
							{#each c.removed as t (t)}<del class="diff-del">{t}</del>{/each}
							{#each c.added as t (t)}<ins class={before ? 'diff-ins' : 'no-underline'}>{t}</ins>{/each}
							{#each c.kept as t (t)}<span class="px-1 text-ink-muted">{t}</span>{/each}
						</span>
					{:else}<ValueDiff before={c.before} after={c.after} />{/if}
				</dd>
			</div>
		{/each}
	</dl>
{/if}
