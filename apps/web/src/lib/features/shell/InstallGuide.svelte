<script lang="ts">
// How to install the app in a browser that has no dialog for it. The *Install* tab opens it.
import { brand } from '@tercero/shared';
import { install } from '$lib/platform/install.svelte.ts';
import { Icon, Sheet } from '$ui';
</script>

<Sheet bind:open={install.guideOpen} title="Install {brand.name}">
	<p class="text-sm text-ink-muted">It opens like any other app, and works offline for places you have seen.</p>
	<ol class="mt-4 space-y-4">
		{#each install.steps as step (step.text)}
			<li class="flex items-center gap-3">
				<span class="grid size-10 shrink-0 place-items-center rounded-control bg-brand-soft text-brand-ink"><Icon name={step.icon} class="size-5" /></span>
				<div>
					<p class="font-medium">{step.text}</p>
					{#if step.hint}<p class="text-sm text-ink-muted">{step.hint}</p>{/if}
				</div>
			</li>
		{/each}
	</ol>
</Sheet>
