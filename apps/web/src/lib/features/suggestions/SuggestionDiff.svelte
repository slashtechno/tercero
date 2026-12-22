<script lang="ts">
// What a change does, field by field: old → new. Used for suggestions and place history. With `current`, fields that
// already have the proposed value are left out, so only real changes show.
import {
	distanceKm,
	type FactsPatch,
	factKeys,
	factText,
	formatHours,
	type LatLng,
	parseHours,
} from '@tercero/shared';
import type { Category, Tag } from '$lib/api/types.ts';
import { distanceText } from '$lib/format/distance.ts';
import { Icon } from '$ui';

let {
	payload,
	current,
	categories,
	tags,
}: {
	payload: Record<string, unknown>;
	current?: Record<string, unknown> | null;
	/** To show names; a stored change holds slugs. */
	categories: Category[];
	tags: Tag[];
} = $props();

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
const NONE = 'not set';
/** A fact nobody has answered. Taking an answer back is a real change, so it always shows. */
const UNKNOWN = 'unknown';

const nameOf = (list: { slug: string; name: string }[], slug: unknown) =>
	list.find((x) => x.slug === slug)?.name ?? String(slug);

function show(key: string, v: unknown): string {
	if (v === undefined || v === null || v === '') return NONE;
	switch (key) {
		case 'location': {
			const at = v as LatLng;
			return `${at.lat.toFixed(5)}, ${at.lng.toFixed(5)}`;
		}
		case 'hours': {
			const h = parseHours(v);
			return h ? formatHours(h) : NONE;
		}
		case 'categorySlug':
			return nameOf(categories, v);
		case 'tagSlugs':
			return (v as string[]).map((slug) => nameOf(tags, slug)).join(', ') || NONE;
		default:
			return String(v);
	}
}

type Row = { key: string; label: string; before?: string; after: string };
const rows = $derived.by((): Row[] => {
	const { attributes, ...fields } = payload;
	const now = (current?.attributes ?? {}) as FactsPatch;
	const next = (attributes ?? {}) as FactsPatch;
	const all: Row[] = Object.keys(fields).map((key) => {
		const label = labels[key] ?? key;
		if (key === 'location' && current?.location) {
			const km = distanceKm(current.location as LatLng, fields.location as LatLng);
			return { key, label, before: 'pin', after: km ? `moved ${distanceText(km)}` : 'pin' };
		}
		return {
			key,
			label,
			before: current ? show(key, current[key]) : undefined,
			after: show(key, fields[key]),
		};
	});
	for (const { key, label } of factKeys) {
		if (!(key in next)) continue;
		const before = current ? factText(now[key]) || UNKNOWN : undefined;
		all.push({ key, label, before, after: factText(next[key]) || UNKNOWN });
	}
	return all.filter((r) => (r.before === undefined ? r.after !== NONE : r.before !== r.after));
});
</script>

{#if rows.length === 0}
	<p class="text-sm text-ink-muted">No visible changes.</p>
{:else}
	<dl class="divide-y divide-line rounded-card border border-line bg-surface text-sm">
		{#each rows as r (r.key)}
			<div class="grid grid-cols-3 gap-2 px-3 py-2">
				<dt class="text-ink-muted">{r.label}</dt>
				<dd class="col-span-2 min-w-0 break-words">
					{#if r.before !== undefined}<span class="text-ink-muted {r.before === NONE || r.before === UNKNOWN ? '' : 'line-through'}">{r.before}</span> <Icon name="arrow-right" class="inline size-3.5 text-ink-muted" /> {/if}
					<span class="font-medium">{r.after}</span>
				</dd>
			</div>
		{/each}
	</dl>
{/if}
