<script lang="ts">
// Create or edit a community: name, description, center (map click), radius, timezone.
import { type CommunityInput, communityInputSchema, slugify } from '@tercero/shared';
import LocationPicker from '$features/places/LocationPicker.svelte';
import { type FieldErrors, validateForm } from '$lib/forms/validate.ts';
import { Button, Field, Input, Select, Textarea } from '$ui';

type Props = {
	initial?: Partial<CommunityInput>;
	submitLabel: string;
	onsubmit: (input: CommunityInput) => Promise<void>;
};
let { initial = {}, submitLabel, onsubmit }: Props = $props();

// Browser's own zone is the likely default for a new community.
const localZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
const zones = Intl.supportedValuesOf('timeZone').map((z) => ({ value: z, label: z }));
// svelte-ignore state_referenced_locally
const seed = initial;
let name = $state(seed.name ?? '');
let description = $state(seed.description ?? '');
let center = $state(seed.center ?? { lat: 40.7128, lng: -74.006 });
let radiusKm = $state(String(seed.radiusKm ?? 25));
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
		radiusKm: Number(radiusKm),
		timezone,
	});
	if (r.errors) {
		errors = r.errors;
		return;
	}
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
	<Field label="Center" hint="Tap the map or drag the pin"><LocationPicker bind:value={center} /></Field>
	<div class="grid grid-cols-2 gap-3">
		<Field label="Radius (km)" error={errors.radiusKm}><Input bind:value={radiusKm} type="number" min="1" max="500" /></Field>
		<Field label="Timezone" error={errors.timezone}><Select bind:value={timezone} options={zones} /></Field>
	</div>
	<Button type="submit" size="sm" loading={busy}>{submitLabel}</Button>
</form>
