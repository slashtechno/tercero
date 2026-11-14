<script lang="ts">
// Create or edit a community: name, description, center (map click), radius, timezone.
import {
	type CommunityInput,
	communityInputSchema,
	kmToUnit,
	longUnitName,
	slugify,
	unitToKm,
} from '@tercero/shared';
import LocationPicker from '$features/places/LocationPicker.svelte';
import { type FieldErrors, validateForm } from '$lib/forms/validate.ts';
import { prefs } from '$lib/preferences.svelte.ts';
import { Button, Field, Input, Select, Textarea } from '$ui';

type Props = {
	initial?: Partial<CommunityInput>;
	submitLabel: string;
	onsubmit: (input: CommunityInput) => Promise<void>;
	oncancel: () => void;
};
let { initial = {}, submitLabel, onsubmit, oncancel }: Props = $props();

// Browser's own zone is the likely default for a new community.
const localZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
// svelte-ignore state_referenced_locally
const seed = initial;
// The browser's list has no "UTC", which is the stored default, so the saved zone is always an option.
const zoneNames = new Set([...Intl.supportedValuesOf('timeZone'), seed.timezone ?? localZone]);
const zones = [...zoneNames].map((z) => ({ value: z, label: z }));
let name = $state(seed.name ?? '');
let description = $state(seed.description ?? '');
let center = $state(seed.center ?? { lat: 40.7128, lng: -74.006 });
// Typed in the person's units, stored in km.
const shownRadius = String(Math.round(kmToUnit(seed.radiusKm ?? 25, prefs.units)));
let radius = $state(shownRadius);
// Untouched, the stored km is kept exactly. Rounding to whole miles and back would change it.
const radiusKm = $derived(
	radius === shownRadius ? (seed.radiusKm ?? 25) : unitToKm(Number(radius), prefs.units),
);
let timezone = $state(seed.timezone ?? localZone);
let errors = $state<FieldErrors>({});
let busy = $state(false);

async function submit(e: SubmitEvent) {
	e.preventDefault();
	const r = validateForm(communityInputSchema, {
		slug: seed.slug ?? slugify(name),
		name,
		description,
		center,
		radiusKm: Math.round(radiusKm * 10) / 10,
		timezone,
	});
	if (r.errors) {
		errors = r.errors;
		return;
	}
	errors = {};
	busy = true;
	try {
		await onsubmit(r.data);
	} finally {
		busy = false;
	}
}
</script>

<form onsubmit={submit} class="space-y-3">
	<Field label="Name" error={errors.name ?? errors.slug}><Input bind:value={name} required /></Field>
	<Field label="Description" error={errors.description}><Textarea bind:value={description} /></Field>
	<Field group label="Center" hint="Search, tap the map, or drag the pin" error={errors['center.lat'] ?? errors['center.lng']}>
		<LocationPicker bind:value={center} radiusKm={radiusKm || undefined} />
	</Field>
	<div class="grid grid-cols-2 gap-3">
		<Field label="Radius ({longUnitName(prefs.units)})" error={errors.radiusKm}><Input bind:value={radius} type="number" min="1" max={Math.floor(kmToUnit(500, prefs.units))} step="any" /></Field>
		<Field label="Timezone" error={errors.timezone}><Select bind:value={timezone} options={zones} /></Field>
	</div>
	<div class="flex gap-2">
		<Button type="submit" size="sm" loading={busy}>{submitLabel}</Button>
		<Button type="button" size="sm" variant="ghost" onclick={oncancel}>Cancel</Button>
	</div>
</form>
