<script lang="ts">
// Me → Settings: per-device display choices. They apply at once and are saved in this browser only.
import { type DistanceUnits, distanceUnits, longUnitName } from '@tercero/shared';
import { prefs, type Theme, themes } from '$lib/preferences.svelte.ts';
import { Chip } from '$ui';

// Records, so adding a unit or theme without a label fails the type check.
const unitLabel: Record<DistanceUnits, string> = { metric: 'Kilometres', imperial: 'Miles' };
const themeLabel: Record<Theme, string> = {
	system: 'System (default)',
	light: 'Light',
	dark: 'Dark',
};
</script>

<fieldset class="space-y-3 rounded-card border border-line bg-surface p-4">
	<legend class="px-1 text-sm font-medium">Display <span class="font-normal text-ink-muted">· this device only</span></legend>
	<div>
		<p class="mb-1.5 text-sm">Distances ({longUnitName(prefs.units)})</p>
		<div class="flex flex-wrap gap-2">
			{#each distanceUnits as u (u)}
				<Chip active={prefs.units === u} onclick={() => prefs.set('units', u)}>{unitLabel[u]}</Chip>
			{/each}
		</div>
	</div>
	<div>
		<p class="mb-1.5 text-sm">Theme</p>
		<div class="flex flex-wrap gap-2">
			{#each themes as t (t)}
				<Chip active={prefs.theme === t} onclick={() => prefs.set('theme', t)}>{themeLabel[t]}</Chip>
			{/each}
		</div>
	</div>
</fieldset>
