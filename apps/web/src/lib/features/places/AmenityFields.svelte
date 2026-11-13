<script lang="ts">
// Editable amenities, driven entirely by the registry. Adding a registry entry adds a field here.
import {
	type Amenities,
	type AmenityDef,
	amenityGroups,
	isSet,
	parseAmenities,
	amenities as registry,
} from '@tercero/shared';
import { Field, Input, Select, Toggle } from '$ui';

let { value = $bindable<Amenities>({}) }: { value?: Amenities } = $props();
// Widened so every kind (including ones no entry currently uses, like `text`) keeps rendering.
const amenities: readonly AmenityDef[] = registry;
// parseAmenities also drops a child value when its parent is cleared.
const set = (key: string, v: string | boolean | undefined) => {
	value = parseAmenities({ ...value, [key]: v === '' ? undefined : v });
};
const visible = (a: AmenityDef) => !a.requires || isSet(value[a.requires]);
</script>

<!-- Every group is closed at first, so the form stays short. A group with answers opens, and shows how many. -->
<div class="divide-y divide-line border-y border-line">
	{#each Object.entries(amenityGroups) as [gkey, glabel] (gkey)}
		{@const fields = amenities.filter((a) => a.group === gkey)}
		{@const answered = fields.filter((a) => value[a.key] !== undefined).length}
		<details open={answered > 0}>
			<summary class="flex min-h-12 cursor-pointer list-none items-center justify-between font-semibold">
				{glabel}
				<span class="text-sm font-normal text-ink-muted">{answered ? `${answered} answered` : 'Optional'}</span>
			</summary>
			<div class="grid gap-2 pb-3 sm:grid-cols-2">
				{#each fields.filter(visible) as a (a.key)}
					{#if a.kind === 'bool'}
						<Toggle label={a.label} value={value[a.key] as boolean | undefined} onchange={(v) => set(a.key, v)} />
					{:else if a.kind === 'enum'}
						<Field label={a.label}>
							<Select value={(value[a.key] as string | undefined) ?? ''} options={a.options} placeholder="Unknown" onchange={(e) => set(a.key, e.currentTarget.value)} />
						</Field>
					{:else}
						<Field label={a.label}>
							<Input value={(value[a.key] as string | undefined) ?? ''} placeholder={a.placeholder} oninput={(e) => set(a.key, e.currentTarget.value)} />
						</Field>
					{/if}
				{/each}
			</div>
		</details>
	{/each}
</div>
