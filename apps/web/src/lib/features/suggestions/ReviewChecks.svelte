<script lang="ts">
// "Before you decide": what a reviewer should know and cannot see in the suggestion. Nothing shows when all is fine.
import { page } from '$app/state';
import { fromHere } from '$features/staff/back.ts';
import type { StaffSuggestion } from '$lib/api/types.ts';
import { checkText } from './check-text.ts';

let { checks }: { checks: StaffSuggestion['checks'] } = $props();
const lines = $derived(checks.map(checkText));
</script>

{#if lines.length}
	<div class="rounded-xl bg-warn-soft p-3 text-sm text-warn">
		<h2 class="font-medium">Before you decide</h2>
		<ul class="mt-1 list-outside list-disc space-y-1 pl-5">
			{#each lines as line, i (i)}<li>{line.text}{#if line.link}&nbsp;<a class="underline" href="{line.link.href}?{fromHere(page.url)}">{line.link.label}</a>{/if}</li>{/each}
		</ul>
	</div>
{/if}
