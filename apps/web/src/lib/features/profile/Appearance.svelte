<script lang="ts">
// Me → Settings: per-device display choices. They apply at once and are saved in this browser only.
import { distanceUnits, longUnitName } from '@tercero/shared';
import { prefs, themes } from '$lib/preferences.svelte.ts';
import { Chip } from '$ui';

const unitLabel = (u: (typeof distanceUnits)[number]) =>
	u === 'imperial' ? 'Miles' : 'Kilometres';
const themeLabel = (t: (typeof themes)[number]) =>
	t === 'system' ? 'System (default)' : t === 'light' ? 'Light' : 'Dark';
</script>

<fieldset class="space-y-3 rounded-card border border-line bg-surface p-4">
	<legend class="px-1 text-sm font-medium">Display <span class="font-normal text-ink-muted">· this device only</span></legend>
	<div>
		<p class="mb-1.5 text-sm">Distances ({longUnitName(prefs.units)})</p>
		<div class="flex flex-wrap gap-2">
			{#each distanceUnits as u (u)}
				<Chip active={prefs.units === u} onclick={() => prefs.set('units', u)}>{unitLabel(u)}</Chip>
			{/each}
		</div>
	</div>
	<div>
		<p class="mb-1.5 text-sm">Theme</p>
		<div class="flex flex-wrap gap-2">
			{#each themes as t (t)}
				<Chip active={prefs.theme === t} onclick={() => prefs.set('theme', t)}>{themeLabel(t)}</Chip>
			{/each}
		</div>
	</div>
</fieldset>
