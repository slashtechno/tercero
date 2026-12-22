<script lang="ts">
// Admin → Categories and tags. An existing one opens to rename, change its icon or delete.
import { type IconName, slugify } from '@tercero/shared';
import { loadTaxonomy } from '$features/places/taxonomy.ts';
import { api, unwrap } from '$lib/api/client.ts';
import { Loaded } from '$lib/api/loaded.svelte.ts';
import { plural } from '$lib/format/text.ts';
import { Busy } from '$lib/forms/busy.svelte.ts';
import {
	Button,
	confirmAction,
	Icon,
	IconPicker,
	Input,
	List,
	LoadedView,
	TextLink,
	toasts,
} from '$ui';

const taxonomy = new Loaded(loadTaxonomy);
$effect(() => {
	taxonomy.reload();
});
const categories = $derived(taxonomy.value?.categories ?? []);
const tags = $derived(taxonomy.value?.tags ?? []);
let newCategory = $state('');
let newIcon = $state<IconName>('pin');
let newTag = $state('');
/** One change at a time: a second click must not send it twice. */
const busy = new Busy();
/** Which add form is open. The lists are what people come for, so both start closed. */
let adding = $state<'category' | 'tag' | null>(null);
/** The one entry that is open for editing. */
let editing = $state<{ id: string; name: string; icon: IconName } | null>(null);

const edit = (x: { id: string; name: string; icon?: string }) =>
	(editing =
		editing?.id === x.id ? null : { id: x.id, name: x.name, icon: (x.icon ?? 'pin') as IconName });

// The API upserts by slug. The slug stays the same on a rename, so links and stored suggestions keep working.
const saveCategory = (json: { slug: string; name: string; icon: IconName; sortOrder: number }) =>
	busy.run(async () => {
		await unwrap(api.admin.taxonomy.categories.$put({ json }));
		editing = null;
		await taxonomy.reload();
	});
const saveTag = (json: { slug: string; name: string }) =>
	busy.run(async () => {
		await unwrap(api.admin.taxonomy.tags.$put({ json }));
		editing = null;
		await taxonomy.reload();
	});
/** Swaps a category with its neighbour, then stores each position that changed. */
async function move(id: string, by: -1 | 1) {
	const order = [...categories];
	const from = order.findIndex((c) => c.id === id);
	const [moved] = order.splice(from, 1);
	if (!moved) return;
	order.splice(from + by, 0, moved);
	await busy.run(async () => {
		for (const [sortOrder, { slug, name, icon, ...c }] of order.entries())
			if (c.sortOrder !== sortOrder)
				await unwrap(
					api.admin.taxonomy.categories.$put({
						json: { slug, name, icon: icon as IconName, sortOrder },
					}),
				);
		await taxonomy.reload();
	});
}
// An existing slug would silently overwrite that entry.
function checkNew(name: string, existing: { slug: string }[]): string | null {
	const slug = slugify(name);
	if (slug.length < 2) {
		toasts.push('error', 'Use at least two letters or numbers');
		return null;
	}
	if (existing.some((x) => x.slug === slug)) {
		toasts.push('error', `“${name}” already exists`);
		return null;
	}
	return slug;
}
async function addCategory(e: SubmitEvent) {
	e.preventDefault();
	const slug = checkNew(newCategory, categories);
	if (!slug) return;
	const sortOrder = Math.max(-1, ...categories.map((c) => c.sortOrder)) + 1;
	await saveCategory({ slug, name: newCategory, icon: newIcon, sortOrder });
	newCategory = '';
	newIcon = 'pin';
	adding = null;
}
async function addTag(e: SubmitEvent) {
	e.preventDefault();
	const slug = checkNew(newTag, tags);
	if (!slug) return;
	await saveTag({ slug, name: newTag });
	newTag = '';
	adding = null;
}
async function remove(kind: 'categories' | 'tags', id: string, name: string) {
	const yes = await confirmAction({
		title: `Delete ${name}?`,
		body: 'No place uses it.',
		action: 'Delete',
		tone: 'danger',
	});
	if (!yes) return;
	await busy.run(async () => {
		await unwrap(api.admin.taxonomy[kind][':id'].$delete({ param: { id } }));
		await taxonomy.reload();
	});
}
</script>

{#snippet editor(kind: 'categories' | 'tags', entry: { id: string; name: string; slug: string; _count: { places: number } }, save: (e: { name: string; icon: IconName }) => Promise<void>)}
	{#if editing?.id === entry.id}
		<form class="space-y-2 px-3 pb-3" onsubmit={(e) => { e.preventDefault(); if (editing) return save(editing); }}>
			<Input bind:value={editing.name} aria-label="Name" required maxlength={60} />
			{#if kind === 'categories'}
				{@const at = categories.findIndex((c) => c.id === entry.id)}
				<IconPicker bind:value={editing.icon} />
				<div class="flex gap-2">
					<Button size="sm" variant="secondary" disabled={busy.now || at === 0} onclick={() => move(entry.id, -1)}>Move up</Button>
					<Button size="sm" variant="secondary" disabled={busy.now || at === categories.length - 1} onclick={() => move(entry.id, 1)}>Move down</Button>
				</div>
			{/if}
			{#if entry._count.places}<p class="text-sm text-ink-muted">Used by <TextLink href="/staff?tab=places&{kind === 'categories' ? 'category' : 'tag'}={entry.slug}">{plural(entry._count.places, 'place')}</TextLink>, so it can't be deleted.</p>{/if}
			<div class="flex gap-2">
				<Button size="sm" type="submit" disabled={busy.now}>Save</Button>
				<Button size="sm" variant="ghost" onclick={() => (editing = null)}>Cancel</Button>
				{#if !entry._count.places}<Button size="sm" variant="danger" class="ml-auto" disabled={busy.now} onclick={() => remove(kind, entry.id, entry.name)}>Delete</Button>{/if}
			</div>
		</form>
	{/if}
{/snippet}

<LoadedView of={taxonomy}>
{#snippet children()}
{#snippet item(x: { id: string; name: string; _count: { places: number } }, icon?: string)}
	<button type="button" aria-expanded={editing?.id === x.id} class="flex min-h-11 w-full items-center gap-2 px-3 text-left text-sm hover:bg-surface-muted" onclick={() => edit(x)}>{#if icon}<Icon name={icon} />{/if}<span class="flex-1">{x.name}</span><span class="tabular-nums text-ink-muted">{x._count.places ? plural(x._count.places, 'place') : 'Not used'}</span><Icon name="chevron-down" class="size-4 text-ink-muted" /></button>
{/snippet}

{#snippet heading(title: string, kind: 'category' | 'tag')}
	<div class="flex items-center justify-between gap-2">
		<h2 class="font-medium">{title}</h2>
		<Button size="sm" variant="secondary" aria-expanded={adding === kind} onclick={() => (adding = adding === kind ? null : kind)}>{#if adding === kind}Cancel{:else}<Icon name="plus" />Add{/if}</Button>
	</div>
{/snippet}

<div class="grid items-start gap-6 sm:grid-cols-2">
	<section class="space-y-3">
		{@render heading('Categories', 'category')}
		{#if adding === 'category'}
			<form onsubmit={addCategory} class="space-y-2">
				<div class="flex gap-2"><Input bind:value={newCategory} placeholder="Name" aria-label="New category" required maxlength={60} /><Button type="submit" disabled={busy.now}>Add</Button></div>
				<IconPicker bind:value={newIcon} />
			</form>
		{/if}
		<List>
			{#each categories as c (c.id)}
				<li>
					{@render item(c, c.icon)}
					{@render editor('categories', c, ({ name, icon }) => saveCategory({ slug: c.slug, name, icon, sortOrder: c.sortOrder }))}
				</li>
			{/each}
		</List>
	</section>
	<section class="space-y-3">
		{@render heading('Tags', 'tag')}
		{#if adding === 'tag'}<form onsubmit={addTag} class="flex gap-2"><Input bind:value={newTag} placeholder="Name" aria-label="New tag" required maxlength={60} /><Button type="submit" disabled={busy.now}>Add</Button></form>{/if}
		{#if tags.length === 0}<p class="text-sm text-ink-muted">No tags yet. Add one, and people can pick it for a place.</p>
		{:else}
			<List>
				{#each tags as t (t.id)}
					<li>
						{@render item(t)}
						{@render editor('tags', t, ({ name }) => saveTag({ slug: t.slug, name }))}
					</li>
				{/each}
			</List>
		{/if}
	</section>
</div>
{/snippet}
</LoadedView>
