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
import { createForm } from '$lib/forms/form.svelte.ts';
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
/** Where the map opens for a new city. Nobody has said where it is yet. */
const start = { lat: 40.7128, lng: -74.006 };
let center = $state(seed.center ?? start);
const placed = $derived(!!seed.center || center.lat !== start.lat || center.lng !== start.lng);
// Typed in the person's units, stored in km.
const shownRadius = String(Math.round(kmToUnit(seed.radiusKm ?? 25, prefs.units)));
let radius = $state(shownRadius);
// Untouched, the stored km is kept exactly. Rounding to whole miles and back would change it.
const radiusKm = $derived(
	radius === shownRadius ? (seed.radiusKm ?? 25) : unitToKm(Number(radius), prefs.units),
);
let timezone = $state(seed.timezone ?? localZone);
const form = createForm<CommunityInput>({
	schema: () => communityInputSchema,
	values: () => ({
		slug: seed.slug ?? slugify(name),
		name,
		description,
		center,
		radiusKm: Math.round(radiusKm * 10) / 10,
		timezone,
	}),
	save: async (input): Promise<void> =>
		placed ? onsubmit(input) : form.fail({ 'center.lat': 'Search for the city, or tap the map.' }),
});
</script>

<form onsubmit={form.submit} class="space-y-3">
	<Field label="Name" hint="One city, or neighboring cities together." error={form.errors.name ?? form.errors.slug}><Input bind:value={name} required /></Field>
	<Field label="Description" error={form.errors.description} hint="Shown in search results and link previews, not on the city page."><Textarea bind:value={description} /></Field>
	<Field group label="Center" hint="Search, tap the map or drag the pin. The circle is the area the city covers." error={form.errors['center.lat'] ?? form.errors['center.lng']}>
		<LocationPicker bind:value={center} radiusKm={radiusKm || undefined} />
	</Field>
	<div class="grid grid-cols-2 gap-3">
		<Field label="Radius ({longUnitName(prefs.units)})" error={form.errors.radiusKm}><Input bind:value={radius} type="number" min="1" max={Math.floor(kmToUnit(500, prefs.units))} step="any" /></Field>
		<Field label="Time zone" error={form.errors.timezone}><Select bind:value={timezone} options={zones} /></Field>
	</div>
	<div class="flex gap-2">
		<Button type="submit" size="sm" loading={form.busy}>{submitLabel}</Button>
		<Button size="sm" variant="ghost" onclick={oncancel}>Cancel</Button>
	</div>
</form>
