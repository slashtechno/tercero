<script lang="ts">
// The foot of every page except the city page, which has it in its list: where the information comes from, what this app is, and its code.
import { brand } from '@tercero/shared';
import { TextLink } from '$ui';

let { about = true }: { about?: boolean } = $props();
</script>

<footer class="border-t border-line py-5 text-sm text-ink-muted">
	<p>Information is best-effort. It comes from member contributions and public sources.{#if about}{' '}<TextLink href="/about">About {brand.name}</TextLink>.{/if}{' '}<TextLink href={brand.repository}>Source on GitHub</TextLink></p>
</footer>
