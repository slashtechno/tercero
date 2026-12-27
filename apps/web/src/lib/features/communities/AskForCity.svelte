<script lang="ts">
// The way to ask for a city that is not here. Shown where someone looks for a city and may not find it.
import { page } from '$app/state';
import { TextLink } from '$ui';
import { requestHref } from './request-link.ts';

let { question = 'Not here yet?' }: { question?: string } = $props();
</script>

<p class="text-sm text-ink-muted">{question} <TextLink href={requestHref(page.url)} data-sveltekit-replacestate data-sveltekit-noscroll>Ask for your city</TextLink></p>
