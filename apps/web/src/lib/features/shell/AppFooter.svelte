<script lang="ts">
// The foot of every page except the city page, which has it in its list: where the information comes from, and what this app is.
import { brand } from '@tercero/shared';
import { TextLink } from '$ui';

let { about = true }: { about?: boolean } = $props();
</script>

<footer class="border-t border-line py-5 text-sm text-ink-muted">
	<p>Information is best-effort. It comes from community contributions and public sources.{#if about}{' '}<TextLink href="/welcome">About {brand.name}</TextLink>{/if}</p>
</footer>
