<script lang="ts">
// One form for: new-place suggestion, update suggestion, staff edit. Mode only changes the submit label.
import {
	type Amenities,
	type PlaceDetails,
	placeDetailsSchema,
	placePatchSchema,
} from '@tercero/shared';
import { type Snippet, tick } from 'svelte';
import type { z } from 'zod';
import { ApiRequestError } from '$lib/api/client.ts';
import type { Category, Tag } from '$lib/api/types.ts';
import { errorsFromApi, type FieldErrors, validateForm } from '$lib/forms/validate.ts';
import { Button, Chip, Field, Input, Select, Textarea } from '$ui';
import AmenityFields from './AmenityFields.svelte';
import HoursFields from './HoursFields.svelte';
import LocationPicker from './LocationPicker.svelte';

type Props = {
	categories: Category[];
	tags: Tag[];
	initial?: Partial<PlaceDetails>;
	defaultCenter: { lat: number; lng: number };
	submitLabel: string;
	partial?: boolean;
	/** Scrolls to and highlights a section on open, e.g. "Wrong location?" links. */
	focus?: 'location';
	/** Extra fields rendered above the submit button (e.g. a note for moderators). */
	children?: Snippet;
	onsubmit: (details: PlaceDetails | Partial<PlaceDetails>) => Promise<void>;
};
let {
	categories,
	tags,
	initial = {},
	defaultCenter,
	submitLabel,
	partial = false,
	focus,
	children,
	onsubmit,
}: Props = $props();

let formEl = $state<HTMLFormElement>();
let locationEl = $state<HTMLDivElement>();
$effect(() => {
	if (focus === 'location') locationEl?.scrollIntoView({ block: 'center' });
});

// Form state seeds from `initial` once, on mount; later prop changes never overwrite user edits.
// svelte-ignore state_referenced_locally
const seed = { ...initial, location: initial.location ?? defaultCenter };
let name = $state(seed.name ?? '');
let categorySlug = $state(seed.categorySlug ?? '');
let description = $state(seed.description ?? '');
let address = $state(seed.address ?? '');
let website = $state(seed.website ?? '');
let phone = $state(seed.phone ?? '');
let location = $state(seed.location);
let attributes = $state<Amenities>(seed.attributes ?? {});
let hours = $state(seed.hours ?? null);
let tagSlugs = $state<string[]>(seed.tagSlugs ?? []);
let errors = $state<FieldErrors>({});
let busy = $state(false);

// Errors for keys without their own field (hours, amenities, tags, form-level) are listed above the button.
const fieldKeys = [
	'name',
	'categorySlug',
	'location.lat',
	'location.lng',
	'address',
	'description',
	'website',
	'phone',
];
const sectionLabels: Record<string, string> = {
	hours: 'Opening hours',
	attributes: 'Amenities',
	tagSlugs: 'Tags',
};
const otherErrors = $derived(
	Object.entries(errors)
		.filter(([k]) => !fieldKeys.includes(k))
		.map(([k, msg]) => {
			const label = sectionLabels[k.split('.')[0] ?? ''];
			return label ? `${label}: ${msg}` : msg;
		}),
);

async function showErrors(next: FieldErrors) {
	errors = next;
	await tick();
	formEl?.querySelector('.text-danger')?.scrollIntoView({ block: 'center', behavior: 'smooth' });
}

const toggleTag = (slug: string) =>
	(tagSlugs = tagSlugs.includes(slug) ? tagSlugs.filter((t) => t !== slug) : [...tagSlugs, slug]);

async function submit(e: SubmitEvent) {
	e.preventDefault();
	const values = {
		name,
		categorySlug,
		description,
		address,
		website,
		phone,
		location,
		attributes,
		hours,
		tagSlugs,
	};
	const schema: z.ZodType<Partial<PlaceDetails>> = partial ? placePatchSchema : placeDetailsSchema;
	const result = validateForm(schema, values);
	if (result.errors) return showErrors(result.errors);
	errors = {};
	// Partial mode (updates) sends only what changed, so reviewers see a focused diff.
	const data = partial
		? Object.fromEntries(
				Object.entries(result.data).filter(
					([k, v]) => JSON.stringify(v) !== JSON.stringify(seed[k as keyof typeof seed]),
				),
			)
		: result.data;
	if (partial && Object.keys(data).length === 0) return showErrors({ _: 'Nothing changed yet.' });
	const pinUntouched = location.lat === defaultCenter.lat && location.lng === defaultCenter.lng;
	if (
		!partial &&
		pinUntouched &&
		!confirm("The map pin hasn't moved, so the place will sit at the default spot. Submit anyway?")
	) {
		locationEl?.scrollIntoView({ block: 'center', behavior: 'smooth' });
		return;
	}
	busy = true;
	try {
		await onsubmit(data);
	} catch (err) {
		// Server-side validation/conflicts become field errors; anything else goes to the global error toast.
		if (!(err instanceof ApiRequestError)) throw err;
		await showErrors({ _: err.message, ...errorsFromApi(err.details) });
	} finally {
		busy = false;
	}
}
</script>

<form bind:this={formEl} onsubmit={submit} class="space-y-5">
	<Field label="Name" error={errors.name}><Input bind:value={name} required={!partial} /></Field>
	<Field label="Category" error={errors.categorySlug}>
		<Select bind:value={categorySlug} options={categories.map((c) => ({ value: c.slug, label: c.name }))} placeholder="Choose a category" />
	</Field>
	<div bind:this={locationEl} class={focus === 'location' ? 'rounded-xl ring-2 ring-brand ring-offset-4' : ''}>
		<Field group label="Location" hint="Drag the pin or tap the map" error={errors['location.lat'] ?? errors['location.lng']}>
			<LocationPicker bind:value={location} />
		</Field>
	</div>
	<Field label="Address" error={errors.address}><Input bind:value={address} placeholder="Street, city" /></Field>
	<Field label="Description" error={errors.description}><Textarea bind:value={description} placeholder="What makes this a good place to spend time?" /></Field>
	<details open={!!(website || phone || errors.website || errors.phone)} class="border-y border-line">
		<summary class="flex min-h-12 cursor-pointer list-none items-center justify-between font-semibold">
			Contact<span class="text-sm font-normal text-ink-muted">{website || phone ? 'answered' : 'Optional'}</span>
		</summary>
		<div class="grid gap-4 pb-3 sm:grid-cols-2">
			<Field label="Website" error={errors.website}><Input bind:value={website} type="url" placeholder="https://" /></Field>
			<Field label="Phone" error={errors.phone}><Input bind:value={phone} type="tel" /></Field>
		</div>
	</details>
	<AmenityFields bind:value={attributes} />
	<HoursFields bind:value={hours} />
	{#if tags.length}
		<div>
			<p class="mb-2 text-sm font-medium">Tags</p>
			<div class="flex flex-wrap gap-2">
				{#each tags as t (t.slug)}<Chip active={tagSlugs.includes(t.slug)} onclick={() => toggleTag(t.slug)}>{t.name}</Chip>{/each}
			</div>
		</div>
	{/if}
	{@render children?.()}
	{#if otherErrors.length}
		<ul class="space-y-1 text-sm text-danger" role="alert">{#each otherErrors as msg, i (i)}<li>{msg}</li>{/each}</ul>
	{/if}
	<Button type="submit" loading={busy} class="w-full">{submitLabel}</Button>
</form>
