<script lang="ts">
// One form for a new place and for a change to one (with `baseline`): suggestions, staff edits and moderator corrections.
import {
	diffPlace,
	type Facts,
	type LatLng,
	type PlaceDetails,
	type PlacePatch,
	placeDetailsSchema,
} from '@tercero/shared';
import { type Snippet, tick } from 'svelte';
import type { Category, Tag } from '$lib/api/types.ts';
import { createForm } from '$lib/forms/form.svelte.ts';
import {
	Button,
	Chip,
	confirmAction,
	Field,
	Input,
	Section,
	Sections,
	Select,
	Textarea,
} from '$ui';
import FactFields from './FactFields.svelte';
import HoursFields from './HoursFields.svelte';
import LocationPicker from './LocationPicker.svelte';

type SectionKey = 'hours' | 'attributes' | 'tagSlugs';

type Props = {
	categories: Category[];
	tags: Tag[];
	/** The place as it is now. Makes this a change: `onsubmit` gets what differs from it, and at least one thing must. */
	baseline?: PlaceDetails;
	/** What the fields start with. Defaults to `baseline`; differs when a moderator edits someone's suggestion. */
	initial?: Partial<PlaceDetails>;
	defaultCenter: { lat: number; lng: number };
	/** The community's timezone: opening hours and special dates are in it. */
	timezone: string;
	submitLabel: string;
	/** Called with the pin at the start and after each move. */
	onpin?: (at: LatLng) => void;
	/** Why a place cannot be where the pin is. Blocks saving. */
	pinError?: string;
	/** Scrolls to and highlights a section on open, e.g. "Wrong location?" links. */
	focus?: 'location';
	/** Extra fields rendered above the submit button (e.g. a note for moderators). */
	children?: Snippet;
	/** `change` is what differs from `baseline`; empty for a new place. */
	onsubmit: (details: PlaceDetails, change: PlacePatch) => Promise<void>;
	/** The page is busy with another write, so saving waits. */
	disabled?: boolean;
};
let {
	categories,
	tags,
	baseline,
	initial = baseline ?? {},
	defaultCenter,
	timezone,
	submitLabel,
	onpin,
	pinError,
	focus,
	children,
	onsubmit,
	disabled = false,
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
$effect(() => onpin?.(location));
let attributes = $state<Facts>(seed.attributes ?? {});
let hours = $state(seed.hours ?? null);
let tagSlugs = $state<string[]>(seed.tagSlugs ?? []);

const toggleTag = (slug: string) =>
	(tagSlugs = tagSlugs.includes(slug) ? tagSlugs.filter((t) => t !== slug) : [...tagSlugs, slug]);

const form = createForm<PlaceDetails>({
	schema: () => placeDetailsSchema,
	values: () => ({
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
	}),
	onerrors: async () => {
		await tick();
		formEl
			?.querySelector('.text-danger-ink')
			?.scrollIntoView({ block: 'center', behavior: 'smooth' });
	},
	save: async (values): Promise<void> => {
		if (pinError) {
			locationEl?.scrollIntoView({ block: 'center', behavior: 'smooth' });
			return;
		}
		const change = baseline ? diffPlace(baseline, values) : {};
		if (baseline && Object.keys(change).length === 0) {
			await form.fail({ _: 'Nothing changed yet.' });
			return;
		}
		const pinUntouched = location.lat === defaultCenter.lat && location.lng === defaultCenter.lng;
		if (
			!baseline &&
			pinUntouched &&
			!(await confirmAction({
				title: 'Is the pin in the right place?',
				body: 'It is still where it started.',
				action: 'Yes, keep it there',
			}))
		) {
			locationEl?.scrollIntoView({ block: 'center', behavior: 'smooth' });
			return;
		}
		await onsubmit(values, change);
	},
});
const topKey = (path: string) => path.split('.')[0] ?? '';
// Errors for keys without their own field (hours, facts, tags, form-level) are listed above the button.
// A Record, so a new section in the schema fails the type check until it has a label.
const sectionLabels: Record<SectionKey, string> = {
	hours: 'Opening hours',
	attributes: 'What is it like',
	tagSlugs: 'Tags',
};
const otherErrors = $derived(
	Object.entries(form.errors)
		.filter(([k]) => !(topKey(k) in placeDetailsSchema.shape) || topKey(k) in sectionLabels)
		.map(([k, msg]) => {
			const label = sectionLabels[topKey(k) as SectionKey];
			return label ? `${label}: ${msg}` : msg;
		}),
);
</script>

<form bind:this={formEl} onsubmit={form.submit} class="space-y-5">
	<Field label="Name" error={form.errors.name}><Input bind:value={name} required /></Field>
	<Field label="Category" error={form.errors.categorySlug}>
		<Select bind:value={categorySlug} options={categories.map((c) => ({ value: c.slug, label: c.name }))} placeholder="Choose a category" />
	</Field>
	<div bind:this={locationEl} class={focus === 'location' ? 'rounded-control ring-2 ring-brand ring-offset-4 ring-offset-canvas' : ''}>
		<Field group label="Where is it?" hint="Search, tap the map or drag the pin. The address comes from the pin." error={pinError ?? form.errors.address ?? form.errors['location.lat'] ?? form.errors['location.lng']}>
			<LocationPicker bind:value={location} bind:address />
		</Field>
	</div>
	<Field label="Description" error={form.errors.description}><Textarea bind:value={description} placeholder="What makes this a good place to spend time?" /></Field>
	<Sections>
		<Section title="Contact" status={website || phone ? 'answered' : 'Optional'} open={!!(website || phone || form.errors.website || form.errors.phone)}>
			<div class="grid gap-4 sm:grid-cols-2">
				<Field label="Website" error={form.errors.website}><Input bind:value={website} type="url" placeholder="https://" /></Field>
				<Field label="Phone" error={form.errors.phone}><Input bind:value={phone} type="tel" /></Field>
			</div>
		</Section>
	</Sections>
	<FactFields bind:value={attributes} />
	<HoursFields bind:value={hours} {timezone} />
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
		<ul class="space-y-1 text-sm text-danger-ink" role="alert">{#each otherErrors as msg, i (i)}<li>{msg}</li>{/each}</ul>
	{/if}
	<Button type="submit" loading={form.busy} {disabled} class="w-full">{submitLabel}</Button>
</form>
