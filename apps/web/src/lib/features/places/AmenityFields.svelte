<script lang="ts">
// Editable amenities, driven entirely by the registry. Adding a registry entry adds a field here.
import {
	type Amenities,
	type AmenityDef,
	amenityGroups,
	isApplicable,
	parseAmenities,
	amenities as registry,
} from '@tercero/shared';
import { Field, Input, Section, Sections, Segmented, Select } from '$ui';

let { value = $bindable<Amenities>({}) }: { value?: Amenities } = $props();
// Widened so every kind (including ones no entry currently uses, like `text`) keeps rendering.
const amenities: readonly AmenityDef[] = registry;
// parseAmenities also drops a child value when its parent is cleared or the field stops applying.
const set = (key: string, v: string | boolean | undefined) => {
	value = parseAmenities({ ...value, [key]: v === '' ? undefined : v });
};
// Free text is kept as typed (parsing would trim each keystroke, so a space could never be typed). The schema trims on submit.
const setText = (key: string, v: string) => {
	const { [key]: _, ...rest } = value;
	value = v === '' ? rest : { ...rest, [key]: v };
};
// Every choice list starts with Unknown, which is also what an unanswered field shows.
const unknown = { value: '', label: 'Unknown' };
const yesNo = [unknown, { value: 'yes', label: 'Yes' }, { value: 'no', label: 'No' }];
const toChoice = (v: unknown) => (v === true ? 'yes' : v === false ? 'no' : '');
const fromChoice = (v: string) => (v === '' ? undefined : v === 'yes');
const visible = (a: AmenityDef) => isApplicable(a, value);
</script>

<!-- Every group is closed at first, so the form stays short. A group with answers opens, and shows how many. -->
<Sections>
	{#each Object.entries(amenityGroups) as [gkey, glabel] (gkey)}
		{@const fields = amenities.filter((a) => a.group === gkey)}
		{@const answered = fields.filter((a) => value[a.key] !== undefined).length}
		<Section title={glabel} status={answered ? `${answered} answered` : 'Optional'} open={answered > 0}>
			<div class="space-y-3">
				{#each fields.filter(visible) as a (a.key)}
					{#if a.kind === 'bool'}
						<div class="flex items-center justify-between gap-4">
							<span class="text-sm">{a.label}</span>
							<div class="w-44 shrink-0">
								<Segmented label={a.label} options={yesNo} value={toChoice(value[a.key])} onchange={(v) => set(a.key, fromChoice(v))} />
							</div>
						</div>
					{:else if a.kind === 'enum' && a.options.length <= 4}
						<div class="space-y-1.5">
							<span class="block text-sm">{a.label}</span>
							<Segmented label={a.label} options={[unknown, ...a.options]} value={(value[a.key] as string | undefined) ?? ''} onchange={(v) => set(a.key, v)} />
						</div>
					{:else if a.kind === 'enum'}
						<Field label={a.label}>
							<Select value={(value[a.key] as string | undefined) ?? ''} options={a.options} placeholder="Unknown" onchange={(e) => set(a.key, e.currentTarget.value)} />
						</Field>
					{:else}
						<Field label={a.label}>
							<Input value={(value[a.key] as string | undefined) ?? ''} placeholder={a.placeholder} oninput={(e) => setText(a.key, e.currentTarget.value)} />
						</Field>
					{/if}
				{/each}
			</div>
		</Section>
	{/each}
</Sections>
