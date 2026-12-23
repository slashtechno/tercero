<script lang="ts">
// The way to ask for a city that is not here. Shown where someone looks for a city and may not find it.
import { session } from '$lib/auth';
import { cityRequest } from './city-request.svelte.ts';

let { question = 'Not here yet?' }: { question?: string } = $props();
</script>

<p class="text-sm text-ink-muted">{question} <button type="button" class="text-brand-ink underline" disabled={session.status === 'loading'} onclick={() => cityRequest.start()}>Ask for your city</button></p>
