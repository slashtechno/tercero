<script lang="ts">
// Me → Settings: install the web app. The `pwa-install` component knows the steps for each browser, including the
// Share → Add to Home Screen steps that iPhone needs. Hidden once the app is installed and running on its own.
import { onMount } from 'svelte';
import { PUBLIC_BUILD_TARGET } from '$env/static/public';
import { Button, Card, Icon } from '$ui';

type InstallDialog = HTMLElement & { showDialog: (force?: boolean) => void };
let dialog = $state<InstallDialog>();
let installed = $state(true); // hidden until we know, so the card never flashes in and out

onMount(async () => {
	// The native app is already installed, and has no manifest.
	if (PUBLIC_BUILD_TARGET === 'capacitor') return;
	await import('@khmyznikov/pwa-install');
	installed =
		matchMedia('(display-mode: standalone)').matches ||
		(navigator as Navigator & { standalone?: boolean }).standalone === true;
});
</script>

{#if !installed}
	<Card padding="p-4" class="flex items-center gap-3">
		<span class="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand-soft text-brand-ink"><Icon name="smartphone" class="size-5" /></span>
		<div class="min-w-0 flex-1">
			<h2 class="text-sm font-medium">Install the app</h2>
			<p class="text-sm text-ink-muted">Opens full screen from your home screen, and works offline for places you have seen.</p>
		</div>
		<Button size="sm" onclick={() => dialog?.showDialog(true)}>Install</Button>
	</Card>
	<pwa-install bind:this={dialog} manifest-url="/manifest.webmanifest" disable-chrome></pwa-install>
{/if}
