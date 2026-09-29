<script lang="ts">
// Read-only amenity grid, driven entirely by the registry.
import { type Amenities, amenities, amenityGroups, amenityValueLabel } from '@tercero/shared';
import { Icon } from '$ui';

let { attributes }: { attributes: Amenities } = $props();
const groups = $derived(
	Object.entries(amenityGroups)
		.map(([key, label]) => ({
			key,
			label,
			items: amenities.filter((a) => a.group === key && attributes[a.key] !== undefined),
		}))
		.filter((g) => g.items.length),
);
</script>

{#if groups.length === 0}
	<p class="text-sm text-ink-muted">No details yet. Know this place? Suggest an update.</p>
{:else}
	<dl class="space-y-4">
		{#each groups as g (g.key)}
			<div>
				<dt class="mb-1.5 text-xs font-medium uppercase tracking-wide text-ink-muted">{g.label}</dt>
				<dd class="grid grid-cols-2 gap-2">
					{#each g.items as a (a.key)}
						<div class="flex items-center gap-2 rounded-xl bg-surface-muted px-3 py-2 text-sm">
							<Icon name={a.icon} class="size-4 shrink-0 text-ink-muted" />
							<div class="min-w-0 leading-tight">
								<p class="truncate text-xs text-ink-muted">{a.label}</p>
								<p class="font-medium">{amenityValueLabel(a, attributes[a.key])}</p>
							</div>
						</div>
					{/each}
				</dd>
			</div>
		{/each}
	</dl>
{/if}
