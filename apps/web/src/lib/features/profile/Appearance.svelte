<script lang="ts">
// Me → Settings: per-device display choices. They apply at once and are saved in this browser only.
import { type DistanceUnits, distanceUnits, longUnitName } from '@tercero/shared';
import { prefs, type Theme, themes } from '$lib/preferences.svelte.ts';
import { Card, Segmented } from '$ui';

// Records, so adding a unit or theme without a label fails the type check.
const unitLabel: Record<DistanceUnits, string> = { metric: 'Kilometres', imperial: 'Miles' };
const themeLabel: Record<Theme, string> = {
	system: 'System (default)',
	light: 'Light',
	dark: 'Dark',
};
</script>

<Card padding="p-4" class="space-y-3">
	<h2 class="text-sm font-medium">Display <span class="font-normal text-ink-muted">· this device only</span></h2>
	<div>
		<p class="mb-1.5 text-sm">Distances ({longUnitName(prefs.units)})</p>
		<Segmented label="Distances" value={prefs.units} onchange={(v) => prefs.set('units', v as DistanceUnits)} options={distanceUnits.map((u) => ({ value: u, label: unitLabel[u] }))} />
	</div>
	<div>
		<p class="mb-1.5 text-sm">Theme</p>
		<Segmented label="Theme" value={prefs.theme} onchange={(v) => prefs.set('theme', v as Theme)} options={themes.map((t) => ({ value: t, label: themeLabel[t] }))} />
	</div>
</Card>
