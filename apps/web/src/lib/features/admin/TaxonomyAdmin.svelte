<script lang="ts">
// Admin → Categories and tags. A new one is added at the top; an existing one opens to rename, change its icon or delete.
import { type IconName, slugify } from '@tercero/shared';
import { loadTaxonomy } from '$features/places/taxonomy.ts';
import { api, unwrap } from '$lib/api/client.ts';
import { Loaded } from '$lib/api/loaded.svelte.ts';
import { plural } from '$lib/format/text.ts';
import { Button, Icon, IconPicker, Input, List, LoadedView, TextLink, toasts } from '$ui';

const taxonomy = new Loaded(loadTaxonomy);
$effect(() => {
	taxonomy.reload();
});
const categories = $derived(taxonomy.value?.categories ?? []);
const tags = $derived(taxonomy.value?.tags ?? []);
let newCategory = $state('');
let newIcon = $state<IconName>('pin');
let newTag = $state('');
/** The one entry that is open for editing. */
let editing = $state<{ id: string; name: string; icon: IconName } | null>(null);

const edit = (x: { id: string; name: string; icon?: string }) =>
	(editing =
		editing?.id === x.id ? null : { id: x.id, name: x.name, icon: (x.icon ?? 'pin') as IconName });

// The API upserts by slug. The slug stays the same on a rename, so links and stored suggestions keep working.
async function saveCategory(json: {
	slug: string;
	name: string;
	icon: IconName;
	sortOrder: number;
}) {
	await unwrap(api.admin.taxonomy.categories.$put({ json }));
	editing = null;
	await taxonomy.reload();
}
async function saveTag(json: { slug: string; name: string }) {
	await unwrap(api.admin.taxonomy.tags.$put({ json }));
	editing = null;
	await taxonomy.reload();
}
/** Swaps a category with its neighbour, then stores each position that changed. */
async function move(id: string, by: -1 | 1) {
	const order = [...categories];
	const from = order.findIndex((c) => c.id === id);
	const [moved] = order.splice(from, 1);
	if (!moved) return;
	order.splice(from + by, 0, moved);
	for (const [sortOrder, { slug, name, icon, ...c }] of order.entries())
		if (c.sortOrder !== sortOrder)
			await unwrap(
				api.admin.taxonomy.categories.$put({
					json: { slug, name, icon: icon as IconName, sortOrder },
				}),
			);
	await taxonomy.reload();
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
}
async function addTag(e: SubmitEvent) {
	e.preventDefault();
	const slug = checkNew(newTag, tags);
	if (!slug) return;
	await saveTag({ slug, name: newTag });
	newTag = '';
}
async function remove(kind: 'categories' | 'tags', id: string, name: string) {
	if (!confirm(`Delete “${name}”? Only possible while no place uses it.`)) return;
	await unwrap(api.admin.taxonomy[kind][':id'].$delete({ param: { id } }));
	await taxonomy.reload();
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
					<Button size="sm" variant="secondary" disabled={at === 0} onclick={() => move(entry.id, -1)}>Move up</Button>
					<Button size="sm" variant="secondary" disabled={at === categories.length - 1} onclick={() => move(entry.id, 1)}>Move down</Button>
				</div>
			{/if}
			{#if entry._count.places}<p class="text-sm"><TextLink href="/staff?tab=places&{kind === 'categories' ? 'category' : 'tag'}={entry.slug}">See {plural(entry._count.places, 'place')}</TextLink></p>{/if}
			<div class="flex gap-2">
				<Button size="sm" type="submit">Save</Button>
				<Button size="sm" variant="ghost" onclick={() => (editing = null)}>Cancel</Button>
				<Button size="sm" variant="danger" class="ml-auto" onclick={() => remove(kind, entry.id, entry.name)}>Delete</Button>
			</div>
		</form>
	{/if}
{/snippet}

<LoadedView of={taxonomy}>
{#snippet children()}
<div class="grid items-start gap-6 sm:grid-cols-2">
	<section class="space-y-3">
		<h2 class="font-medium">Categories</h2>
		<form onsubmit={addCategory} class="space-y-2">
			<div class="flex gap-2"><Input bind:value={newCategory} placeholder="New category" aria-label="New category" required maxlength={60} /><Button type="submit">Add</Button></div>
			{#if newCategory.trim()}<IconPicker bind:value={newIcon} />{/if}
		</form>
		<List>
			{#each categories as c (c.id)}
				<li>
					<button type="button" aria-expanded={editing?.id === c.id} class="flex min-h-12 w-full items-center gap-2 px-3 text-left text-sm hover:bg-canvas" onclick={() => edit(c)}><Icon name={c.icon} /><span class="flex-1">{c.name} <span class="text-ink-muted">· {plural(c._count.places, 'place')}</span></span><span class="text-ink-muted">Edit</span></button>
					{@render editor('categories', c, ({ name, icon }) => saveCategory({ slug: c.slug, name, icon, sortOrder: c.sortOrder }))}
				</li>
			{/each}
		</List>
	</section>
	<section class="space-y-3">
		<h2 class="font-medium">Tags</h2>
		<form onsubmit={addTag} class="flex gap-2"><Input bind:value={newTag} placeholder="New tag" aria-label="New tag" required maxlength={60} /><Button type="submit">Add</Button></form>
		{#if tags.length === 0}<p class="text-sm text-ink-muted">No tags yet. Members can pick any tag you add here for a place.</p>
		{:else}
			<List>
				{#each tags as t (t.id)}
					<li>
						<button type="button" aria-expanded={editing?.id === t.id} class="flex min-h-12 w-full items-center gap-2 px-3 text-left text-sm hover:bg-canvas" onclick={() => edit(t)}><span class="flex-1">{t.name} <span class="text-ink-muted">· {plural(t._count.places, 'place')}</span></span><span class="text-ink-muted">Edit</span></button>
						{@render editor('tags', t, ({ name }) => saveTag({ slug: t.slug, name }))}
					</li>
				{/each}
			</List>
		{/if}
	</section>
</div>
{/snippet}
</LoadedView>
