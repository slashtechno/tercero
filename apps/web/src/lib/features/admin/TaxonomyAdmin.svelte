<script lang="ts">
import { slugify } from '@tercero/shared';
import { api, unwrap } from '$lib/api/client.ts';
import type { Category, Tag } from '$lib/api/types.ts';
import { Badge, Button, Icon, IconPicker, Input, toasts } from '$ui';

let {
	categories,
	tags,
	onchanged,
}: { categories: Category[]; tags: Tag[]; onchanged: () => void } = $props();
let newCategory = $state('');
let newIcon = $state('pin');
let newTag = $state('');
let iconFor = $state<string | null>(null);

async function saveCategory(c: { slug: string; name: string; icon: string; sortOrder: number }) {
	await unwrap(api.admin.taxonomy.categories.$put({ json: c }));
	onchanged();
}
// The API upserts by slug, so an existing slug would silently overwrite that entry.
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
	await unwrap(api.admin.taxonomy.tags.$put({ json: { slug, name: newTag } }));
	newTag = '';
	onchanged();
}
async function remove(kind: 'categories' | 'tags', id: string, name: string) {
	if (!confirm(`Remove “${name}”? Only possible while nothing uses it.`)) return;
	await unwrap(api.admin.taxonomy[kind][':id'].$delete({ param: { id } }));
	onchanged();
}
</script>

<div class="grid gap-6 sm:grid-cols-2">
	<section class="space-y-2">
		<h2 class="font-medium">Categories</h2>
		<form onsubmit={addCategory} class="space-y-2">
			<div class="flex gap-2"><Input bind:value={newCategory} placeholder="New category" required /><Button size="sm" type="submit">Add</Button></div>
			<IconPicker bind:value={newIcon} />
		</form>
		{#each categories as c (c.id)}
			<div class="py-1 text-sm">
				<div class="flex items-center justify-between">
					<button type="button" class="flex items-center gap-2" title="Change icon" onclick={() => (iconFor = iconFor === c.id ? null : c.id)}><Icon name={c.icon} />{c.name}</button>
					<button type="button" class="text-xs text-ink-muted underline" onclick={() => remove('categories', c.id, c.name)}>remove</button>
				</div>
				{#if iconFor === c.id}
					<div class="mt-2"><IconPicker bind:value={() => c.icon, (icon) => saveCategory({ slug: c.slug, name: c.name, icon, sortOrder: c.sortOrder })} /></div>
				{/if}
			</div>
		{/each}
	</section>
	<section class="space-y-2">
		<h2 class="font-medium">Tags</h2>
		<form onsubmit={addTag} class="flex gap-2"><Input bind:value={newTag} placeholder="New tag" required /><Button size="sm" type="submit">Add</Button></form>
		{#each tags as t (t.id)}
			<div class="flex items-center justify-between py-1 text-sm"><span>{t.name} <Badge>{t._count.places}</Badge></span><button type="button" class="text-xs text-ink-muted underline" onclick={() => remove('tags', t.id, t.name)}>remove</button></div>
		{/each}
	</section>
</div>
