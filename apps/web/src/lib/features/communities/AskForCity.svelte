<script lang="ts">
// The way to ask for a city that is not here. Shown where someone looks for a city and may not find it.
import { TextLink } from '$ui';

let { question = 'Not here yet?' }: { question?: string } = $props();
</script>

<p class="text-sm text-ink-muted">{question} <TextLink href="/request-city">Ask for your city</TextLink></p>
