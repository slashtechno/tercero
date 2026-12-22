<script lang="ts">
// Editable facts, drawn from the registry.
import { type Facts, NOTE_MAX, topics } from '@tercero/shared';
import { SvelteSet } from 'svelte/reactivity';
import { FactChip, Input } from '$ui';

let { value = $bindable<Facts>({}) }: { value?: Facts } = $props();

/** Topics whose note was typed in: the box stays while someone clears it to start again. */
const noted = new SvelteSet<string>();

function set(key: string, v: boolean | string | undefined) {
	const { [key]: _, ...others } = value;
	value = v === undefined || v === '' ? others : { ...others, [key]: v };
}
</script>

<fieldset class="space-y-5">
	<legend class="font-medium">What is it like?</legend>
	<p class="text-xs text-ink-muted">Tap once for yes, twice for no. Leave out what you don't know.</p>
	{#each topics as t (t.key)}
		<div class="space-y-2" role="group" aria-label={t.label}>
			<p class="text-sm">{t.label}</p>
			<div class="flex flex-wrap gap-2">
				{#each t.facts as f (f.key)}<FactChip label={f.label} value={value[f.key] as boolean | undefined} onchange={(v) => set(f.key, v)} />{/each}
			</div>
			<!-- The note appears once there is something to add to, so an empty form stays short. -->
			{#if noted.has(t.key) || value[t.key] || t.facts.some((f) => f.key in value)}
				<Input value={(value[t.key] as string | undefined) ?? ''} maxlength={NOTE_MAX} aria-label="{t.label}: note" placeholder="Note, for example: {t.hint}" oninput={(e) => { noted.add(t.key); set(t.key, e.currentTarget.value); }} />
				{#if t.membersNote}<p class="text-xs text-ink-muted">Only signed-in members see this note.</p>{/if}
			{/if}
		</div>
	{/each}
</fieldset>
