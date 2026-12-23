<script lang="ts">
// A text box for text that `Markdown` shows, with a small button that explains the formatting.
import type { ComponentProps } from 'svelte';
import Markdown from './Markdown.svelte';
import Sheet from './Sheet.svelte';
import Textarea from './Textarea.svelte';

let { value = $bindable(''), ...rest }: ComponentProps<typeof Textarea> = $props();
let help = $state(false);
const examples = ['**bold**', '*italic*', '- first\n- second', '> a quote'];
</script>

<Textarea bind:value {...rest} />
<button type="button" onclick={() => (help = true)} class="mt-1 block text-xs text-ink-muted underline hover:text-ink">Formatting</button>

<Sheet bind:open={help} title="Formatting">
	<table class="w-full text-sm">
		<thead class="text-left text-ink-muted"><tr><th class="pb-2 font-normal">You type</th><th class="pb-2 font-normal">People see</th></tr></thead>
		<tbody>
			{#each examples as example (example)}
				<tr class="border-t border-line align-top"><td class="w-1/2 whitespace-pre-line py-2.5 font-mono">{example}</td><td class="py-2.5"><Markdown text={example} /></td></tr>
			{/each}
		</tbody>
	</table>
	<p class="mt-3 text-sm text-ink-muted">An empty line starts a new paragraph. Links are not clickable.</p>
</Sheet>
