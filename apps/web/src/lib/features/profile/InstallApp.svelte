<script lang="ts">
// You → Settings: install the web app. Left out where the browser cannot install it, or it already is.
import { brand } from '@tercero/shared';
import { onMount } from 'svelte';
import { PUBLIC_BUILD_TARGET } from '$env/static/public';
import { install } from '$lib/platform/install.svelte.ts';
import { Button, Card, Icon, Sheet } from '$ui';

let steps = $state<string[] | null>(null);
let open = $state(false);
onMount(() => {
	// The native app is already installed.
	if (PUBLIC_BUILD_TARGET !== 'capacitor') steps = install.steps;
});
</script>

{#if install.ready || steps}
	<Card class="flex items-center gap-3">
		<span class="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand-soft text-brand-ink"><Icon name="smartphone" class="size-5" /></span>
		<div class="min-w-0 flex-1">
			<h2 class="text-sm font-medium">Install the app</h2>
			<p class="text-sm text-ink-muted">Opens in its own window, and works offline for places you have seen.</p>
		</div>
		<Button size="sm" onclick={() => (install.ready ? install.ask() : (open = true))}>Install</Button>
	</Card>
	<Sheet bind:open title="Install {brand.name}">
		<ol class="list-decimal space-y-2 pl-5">{#each steps ?? [] as step (step)}<li>{step}</li>{/each}</ol>
	</Sheet>
{/if}
