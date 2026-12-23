<script lang="ts">
// Shows one word at a time, each rolling up into the place of the last. Put it at the end of a line, so the text around it
// never moves; `end` is punctuation that rolls with the word. Screen readers, search engines and people who asked for less
// motion get the whole list instead.
import { fly } from 'svelte/transition';

const { words, end = '' }: { words: string[]; end?: string } = $props();
let turn = $state(0);

// Quick enough that someone who only glances at the line sees it move.
$effect(() => {
	const timer = setInterval(() => turn++, 1300);
	return () => clearInterval(timer);
});
</script>

<span class="sr-only motion-reduce:not-sr-only">{words.join(', ')}{end}</span>
<span aria-hidden="true" class="inline-grid overflow-hidden whitespace-nowrap align-bottom motion-reduce:hidden">
	{#key turn}
		<span class="col-start-1 row-start-1" in:fly={{ y: '100%', duration: 300 }} out:fly={{ y: '-100%', duration: 300 }}>{words[turn % words.length]}{end}</span>
	{/key}
</span>
