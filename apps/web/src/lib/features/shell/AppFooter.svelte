<script lang="ts">
// The foot of every page except the city page, which has it in its list: where the information comes from, and what this app is.
import { brand } from '@tercero/shared';
import type { Snippet } from 'svelte';
import { TextLink } from '$ui';

let { children, about = true }: { children?: Snippet; about?: boolean } = $props();
</script>

<footer class="space-y-1 border-t border-line py-5 text-sm text-ink-muted">
	{#if children}<p>{@render children()}</p>{/if}
	<p>Information is best-effort. It comes from community contributions and public sources.{#if about}{' '}<TextLink href="/welcome">About {brand.name}</TextLink>{/if}</p>
</footer>
