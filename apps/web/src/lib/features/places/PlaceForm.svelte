<script lang="ts">
// One form for a new place and for a change to one (with `baseline`): suggestions, staff edits and moderator corrections.
// A new place starts with where it is, because a search result fills in the name. Everything optional is one row that
// shows its value and opens to edit it.
import {
	diffPlace,
	type Facts,
	formatHours,
	type LatLng,
	type PlaceDetails,
	type PlacePatch,
	placeDetailsSchema,
} from '@tercero/shared';
import { type Snippet, tick } from 'svelte';
import { page } from '$app/state';
import type { Category, Tag } from '$lib/api/types.ts';
import { plural } from '$lib/format/text.ts';
import { createForm } from '$lib/forms/form.svelte.ts';
import type { GeocodeResult } from '$lib/map';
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

type Send = (details: PlaceDetails, change: PlacePatch) => Promise<void>;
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
	/** Called with the name and the pin at the start and after each change. */
	onidentity?: (name: string, at: LatLng) => void;
	/** Shown under the name and category, for example that the place is listed already. */
	notice?: Snippet;
	/** Why a place cannot be where the pin is. Blocks saving. */
	pinError?: string;
	/** Extra fields rendered above the submit button (e.g. a note for moderators). */
	children?: Snippet;
	/** `change` is what differs from `baseline`; empty for a new place. */
	onsubmit: Send;
	/** For moderators, whose `onsubmit` publishes: a second button that sends the same thing for review instead. */
	onsuggest?: Send;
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
	onidentity,
	notice,
	pinError,
	children,
	onsubmit,
	onsuggest,
	disabled = false,
}: Props = $props();

/** "Wrong location?" links open the form on the map. */
const onLocation = page.url.searchParams.get('focus') === 'location';
/** Whether the second button was pressed. */
let suggest = $state(false);
let formEl = $state<HTMLFormElement>();
let locationEl = $state<HTMLDivElement>();
$effect(() => {
	if (onLocation) locationEl?.scrollIntoView({ block: 'center' });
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
/** The address of the pin is on its way. */
let looking = $state(false);
$effect(() => onidentity?.(name, location));
let attributes = $state<Facts>(seed.attributes ?? {});
let hours = $state(seed.hours ?? null);
let tagSlugs = $state<string[]>(seed.tagSlugs ?? []);

/** Fills in the name of a search result, but never replaces one that a person typed. */
let foundName = '';
function useName(found: GeocodeResult) {
	if (name.trim() && name !== foundName) return;
	name = foundName = found.name;
}

/** "cafe.com" is how people write a web address. */
const webAddress = (text: string) =>
	/^[^\s:/]+\.[^\s:]+$/.test(text.trim()) ? `https://${text.trim()}` : text;

const toggleTag = (slug: string) =>
	(tagSlugs = tagSlugs.includes(slug) ? tagSlugs.filter((t) => t !== slug) : [...tagSlugs, slug]);

const form = createForm<PlaceDetails>({
	schema: () => placeDetailsSchema,
	values: () => ({
		name,
		categorySlug,
		description,
		address,
		website: webAddress(website),
		phone,
		location,
		attributes,
		hours,
		tagSlugs,
	}),
	onerrors: async () => {
		await tick();
		const first = formEl?.querySelector('.text-danger-ink');
		// An error in a closed row cannot be seen or scrolled to.
		const row = first?.closest('details');
		if (row) row.open = true;
		first?.scrollIntoView({ block: 'center', behavior: 'smooth' });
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
		await (suggest && onsuggest ? onsuggest : onsubmit)(values, change);
	},
});
const factCount = $derived(Object.keys(attributes).length);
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

{#snippet where()}
	<div bind:this={locationEl} class={onLocation ? 'rounded-control ring-2 ring-brand ring-offset-4 ring-offset-canvas' : ''}>
		<Field group label="Where is it?" hint="Search, tap the map or drag the pin." error={pinError ?? form.errors.address ?? form.errors['location.lat'] ?? form.errors['location.lng']}>
			<LocationPicker bind:value={location} bind:address bind:looking onchoose={useName} />
		</Field>
	</div>
{/snippet}

<!-- `novalidate`: the browser would block the form without a word when the wrong field is in a closed row. -->
<form bind:this={formEl} onsubmit={form.submit} novalidate class="space-y-5">
	{#if !baseline}{@render where()}{/if}
	<div class="grid gap-5 sm:grid-cols-2">
		<Field label="Name" error={form.errors.name}><Input bind:value={name} required /></Field>
		<Field label="Category" error={form.errors.categorySlug}>
			<Select bind:value={categorySlug} options={categories.map((c) => ({ value: c.slug, label: c.name }))} placeholder="Choose a category" />
		</Field>
	</div>
	{@render notice?.()}
	<div>
		{#if !baseline}<p class="mb-2 text-sm text-ink-muted">Add what you know. The rest can wait.</p>{/if}
		<Sections>
			{#if baseline}
				<Section title="Location" status={address} open={onLocation}>{@render where()}</Section>
			{/if}
			<Section title="What is it like?" status={factCount ? plural(factCount, 'answer') : ''}><FactFields bind:value={attributes} /></Section>
			<Section title="Opening hours" status={hours ? formatHours(hours) : ''}><HoursFields bind:value={hours} {timezone} /></Section>
			<Section title="Description" status={description}>
				<Field label="What makes this a good place to spend time?" error={form.errors.description}><Textarea bind:value={description} /></Field>
			</Section>
			<Section title="Contact" status={[phone, website].filter(Boolean).join(', ')}>
				<div class="grid gap-4 sm:grid-cols-2">
					<Field label="Website" error={form.errors.website}><Input bind:value={website} type="url" placeholder="https://" /></Field>
					<Field label="Phone" error={form.errors.phone}><Input bind:value={phone} type="tel" /></Field>
				</div>
			</Section>
			{#if tags.length}
				<Section title="Tags" status={tags.filter((t) => tagSlugs.includes(t.slug)).map((t) => t.name).join(', ')}>
					<div class="flex flex-wrap gap-2">
						{#each tags as t (t.slug)}<Chip active={tagSlugs.includes(t.slug)} onclick={() => toggleTag(t.slug)}>{t.name}</Chip>{/each}
					</div>
				</Section>
			{/if}
		</Sections>
	</div>
	{@render children?.()}
	{#if otherErrors.length}
		<ul class="space-y-1 text-sm text-danger-ink" role="alert">{#each otherErrors as msg, i (i)}<li>{msg}</li>{/each}</ul>
	{/if}
	<div class="space-y-2">
		<Button type="submit" loading={form.busy && !suggest} disabled={form.busy || disabled || looking} onclick={() => (suggest = false)} class="w-full">{submitLabel}</Button>
		{#if onsuggest}<Button type="submit" variant="secondary" loading={form.busy && suggest} disabled={form.busy || disabled || looking} onclick={() => (suggest = true)} class="w-full">Send as a suggestion</Button>{/if}
	</div>
</form>
