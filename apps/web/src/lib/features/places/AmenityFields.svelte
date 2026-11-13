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

<div class="space-y-5">
	{#each Object.entries(amenityGroups) as [gkey, glabel] (gkey)}
		<fieldset>
			<legend class="mb-2 text-xs font-medium uppercase tracking-wide text-ink-muted">{glabel}</legend>
			<div class="grid gap-2 sm:grid-cols-2">
				{#each amenities.filter((a) => a.group === gkey && visible(a)) as a (a.key)}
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
		</fieldset>
	{/each}
</div>
