<script lang="ts">
// Place details from the registry: key facts first, the rest in groups that open on demand.
import { type Amenities, amenities, amenityGroups, amenityValueLabel } from '@tercero/shared';
import { plural } from '$lib/format/text.ts';
import { Icon, Section } from '$ui';

let { attributes }: { attributes: Amenities } = $props();
const known = $derived(amenities.filter((a) => attributes[a.key] !== undefined));
/** Key facts: the Cost group plus the fields marked `quick`. Only what is true or chosen; a "No" stays in its group. */
const glance = $derived(
	known.filter(
		(a) => (a.group === 'cost' || a.quick) && (a.kind !== 'bool' || attributes[a.key] === true),
	),
);
/** The groups hold what the glance row does not already show. */
const rest = $derived(known.filter((a) => !glance.includes(a)));
const groups = $derived(
	Object.entries(amenityGroups)
		.map(([key, label]) => ({ key, label, items: rest.filter((a) => a.group === key) }))
		.filter((g) => g.items.length),
);
</script>

{#if known.length === 0}
	<p class="text-sm text-ink-muted">No details yet. Know this place? Suggest an update.</p>
{:else}
	<section aria-label="At a glance">
		<ul class="flex flex-wrap gap-x-5 gap-y-2">
			{#each glance as a (a.key)}
				<li class="flex items-center gap-1.5 text-sm font-medium">
					<Icon name={a.icon} class="size-4 shrink-0" />
					{a.kind === 'bool' ? a.label : amenityValueLabel(a, attributes[a.key])}
				</li>
			{/each}
		</ul>
	</section>
	<div class="divide-y divide-line border-y border-line">
		{#each groups as g (g.key)}
			<Section title={g.label} status={plural(g.items.length, 'detail')}>
				<dl class="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1.5 text-sm">
					{#each g.items as a (a.key)}
						<dt class="text-ink-muted">{a.label}</dt>
						<dd class="text-right font-medium">{amenityValueLabel(a, attributes[a.key])}</dd>
					{/each}
				</dl>
			</Section>
		{/each}
	</div>
{/if}
