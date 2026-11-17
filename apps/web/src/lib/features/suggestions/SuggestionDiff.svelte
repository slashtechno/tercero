<script lang="ts">
// Shows what a change does: current → proposed for touched fields. Used for suggestions and place history.
import {
	type Amenities,
	amenities,
	amenityValueLabel,
	formatHours,
	parseHours,
} from '@tercero/shared';
import { Icon } from '$ui';

let {
	payload,
	current,
}: { payload: Record<string, unknown>; current?: Record<string, unknown> | null } = $props();

const labels: Record<string, string> = {
	name: 'Name',
	categorySlug: 'Category',
	location: 'Location',
	description: 'Description',
	address: 'Address',
	website: 'Website',
	phone: 'Phone',
	reason: 'Reason',
	tagSlugs: 'Tags',
	hours: 'Hours',
};

function fmt(key: string, v: unknown): string {
	if (v === undefined || v === null || v === '') return '—';
	if (key === 'location' && typeof v === 'object') {
		const l = v as { lat: number; lng: number };
		return `${l.lat.toFixed(5)}, ${l.lng.toFixed(5)}`;
	}
	if (key === 'hours') {
		const h = parseHours(v);
		return h ? formatHours(h) : '—';
	}
	if (Array.isArray(v)) return v.join(', ') || '—';
	return String(v);
}
const scalarKeys = $derived(Object.keys(payload).filter((k) => k !== 'attributes'));
const proposedAttrs = $derived((payload.attributes as Amenities | undefined) ?? {});
const currentAttrs = $derived((current?.attributes as Amenities | undefined) ?? {});
</script>

<dl class="divide-y divide-line rounded-card border border-line bg-surface text-sm">
	{#each scalarKeys as k (k)}
		<div class="grid grid-cols-3 gap-2 px-3 py-2">
			<dt class="text-ink-muted">{labels[k] ?? k}</dt>
			<dd class="col-span-2">
				{#if current && k in current}<span class="text-ink-muted line-through">{fmt(k, current[k])}</span> <Icon name="arrow-right" class="inline size-3.5 text-ink-muted" /> {/if}
				<span class="font-medium">{fmt(k, payload[k])}</span>
			</dd>
		</div>
	{/each}
	{#each amenities.filter((a) => a.key in proposedAttrs) as a (a.key)}
		<div class="grid grid-cols-3 gap-2 px-3 py-2">
			<dt class="text-ink-muted">{a.label}</dt>
			<dd class="col-span-2">
				{#if current}<span class="text-ink-muted line-through">{amenityValueLabel(a, currentAttrs[a.key]) ?? '—'}</span> <Icon name="arrow-right" class="inline size-3.5 text-ink-muted" /> {/if}
				<span class="font-medium">{amenityValueLabel(a, proposedAttrs[a.key]) ?? '—'}</span>
			</dd>
		</div>
	{/each}
</dl>
