<script lang="ts">
// What is known about a place, one row per topic: what it has, what it does not have, what visitors think, and the note.
import { type Facts, topics } from '@tercero/shared';
import { TextLink } from '$ui';

let { facts, suggestHref }: { facts: Facts; suggestHref: string } = $props();
const rows = $derived(
	topics
		.map((t) => ({
			topic: t,
			has: t.facts.filter((f) => !f.opinion && facts[f.key] === true),
			opinions: t.facts.filter((f) => f.opinion && facts[f.key] === true),
			lacks: t.facts.flatMap((f) => (f.no && facts[f.key] === false ? [f.no] : [])),
			note: facts[t.key],
		}))
		.filter((r) => r.has.length || r.opinions.length || r.lacks.length || r.note),
);
</script>

{#if rows.length === 0}
	<p class="text-sm text-ink-muted">Nobody has added details yet. <TextLink href={suggestHref}>Add Wi-Fi, outlets, seating and more</TextLink></p>
{:else}
	<dl class="divide-y divide-line border-y border-line text-sm">
		{#each rows as r (r.topic.key)}
			<div class="grid grid-cols-3 gap-3 py-2.5">
				<dt class="text-ink-muted">{r.topic.label}</dt>
				<dd class="col-span-2 min-w-0 break-words">
					{#if r.has.length}<p class="font-medium">{r.has.map((f) => f.label).join(', ')}</p>{/if}
					{#if r.lacks.length}<p class="text-ink-muted">{r.lacks.join(', ')}</p>{/if}
					{#if r.opinions.length}<p>Visitors say: {r.opinions.map((f) => f.label.toLowerCase()).join(', ')}</p>{/if}
					{#if r.note}<p>{r.note}</p>{/if}
				</dd>
			</div>
		{/each}
	</dl>
{/if}
