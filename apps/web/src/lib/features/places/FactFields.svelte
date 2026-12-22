<script lang="ts">
// Editable facts, drawn from the registry.
import { type Facts, NOTE_MAX, type Topic, topics } from '@tercero/shared';
import { SvelteSet } from 'svelte/reactivity';
import { Button, FactChip, Icon, Input } from '$ui';

let { value = $bindable<Facts>({}) }: { value?: Facts } = $props();

/** Topics whose note is open. It stays open while someone clears it to start again. */
const noted = new SvelteSet<string>();

const noteOpen = (t: Topic) =>
	noted.has(t.key) || t.key in value || t.facts.some((f) => f.key in value);

function set(key: string, v: boolean | string | undefined) {
	const { [key]: _, ...others } = value;
	value = v === undefined || v === '' ? others : { ...others, [key]: v };
}
</script>

<fieldset class="space-y-5">
	<legend class="font-medium">What is it like?</legend>
	<p class="text-xs text-ink-muted">Tap what's true. Tap again where it can say no, such as “No Wi-Fi”. If it depends, say how in a note. Leave out what you don't know.</p>
	{#each topics as t (t.key)}
		<div class="space-y-2" role="group" aria-label={t.label}>
			<p class="text-sm">{t.label}</p>
			<div class="flex flex-wrap gap-2">
				{#each t.facts as f (f.key)}<FactChip label={f.label} no={f.no} value={value[f.key] as boolean | undefined} onchange={(v) => set(f.key, v)} />{/each}
				{#if !noteOpen(t)}<Button size="sm" variant="ghost" aria-label="{t.label}: add a note" onclick={() => noted.add(t.key)}><Icon name="plus" />Note</Button>{/if}
			</div>
			<!-- The note opens by itself once there is something to add to, so an empty form stays short. -->
			{#if noteOpen(t)}
				<Input value={(value[t.key] as string | undefined) ?? ''} maxlength={NOTE_MAX} aria-label="{t.label}: note" placeholder="Note, for example: {t.hint}" oninput={(e) => { noted.add(t.key); set(t.key, e.currentTarget.value); }} />
			{/if}
		</div>
	{/each}
</fieldset>
