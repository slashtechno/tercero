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
async function addCategory(e: SubmitEvent) {
	e.preventDefault();
	await saveCategory({
		slug: slugify(newCategory),
		name: newCategory,
		icon: newIcon,
		sortOrder: categories.length,
	});
	newCategory = '';
	newIcon = 'pin';
}
async function addTag(e: SubmitEvent) {
	e.preventDefault();
	await unwrap(api.admin.taxonomy.tags.$put({ json: { slug: slugify(newTag), name: newTag } }));
	newTag = '';
	onchanged();
}
async function remove(kind: 'categories' | 'tags', id: string) {
	try {
		await unwrap(api.admin.taxonomy[kind][':id'].$delete({ param: { id } }));
		onchanged();
	} catch (err) {
		toasts.push('error', err instanceof Error ? err.message : 'In use');
	}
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
					<button type="button" class="text-xs text-ink-muted underline" onclick={() => remove('categories', c.id)}>remove</button>
				</div>
				{#if iconFor === c.id}
					<div class="mt-2"><IconPicker bind:value={() => c.icon, (icon) => saveCategory({ ...c, icon })} /></div>
				{/if}
			</div>
		{/each}
	</section>
	<section class="space-y-2">
		<h2 class="font-medium">Tags</h2>
		<form onsubmit={addTag} class="flex gap-2"><Input bind:value={newTag} placeholder="New tag" required /><Button size="sm" type="submit">Add</Button></form>
		{#each tags as t (t.id)}
			<div class="flex items-center justify-between py-1 text-sm"><span>{t.name} <Badge>{t._count.places}</Badge></span><button type="button" class="text-xs text-ink-muted underline" onclick={() => remove('tags', t.id)}>remove</button></div>
		{/each}
	</section>
</div>
