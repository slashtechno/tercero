// Per-device display settings (units, theme). Saved in this browser only; they do not follow the account.
// To add a setting: add a field to `Prefs` and `defaults()`, then a control in features/profile/Appearance.svelte.
import { brand, type DistanceUnits, defaultUnits, distanceUnits } from '@tercero/shared';
import { browser } from '$app/environment';

export const themes = ['system', 'light', 'dark'] as const;
export type Theme = (typeof themes)[number];
type Prefs = { units: DistanceUnits; theme: Theme };

const KEY = `${brand.slug}:prefs`;
const defaults = (): Prefs => ({
	units: defaultUnits(browser ? navigator.language : undefined),
	theme: 'system',
});

function load(): Prefs {
	const base = defaults();
	if (!browser) return base;
	try {
		const saved = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Prefs>;
		return {
			units: distanceUnits.includes(saved.units as DistanceUnits)
				? (saved.units as DistanceUnits)
				: base.units,
			theme: themes.includes(saved.theme as Theme) ? (saved.theme as Theme) : base.theme,
		};
	} catch {
		return base;
	}
}

class Preferences {
	units = $state<DistanceUnits>('metric');
	theme = $state<Theme>('system');

	constructor() {
		Object.assign(this, load());
		this.applyTheme();
	}

	set<K extends keyof Prefs>(key: K, value: Prefs[K]) {
		(this as Prefs)[key] = value;
		try {
			localStorage.setItem(KEY, JSON.stringify({ units: this.units, theme: this.theme }));
		} catch {}
		if (key === 'theme') this.applyTheme();
	}

	/** `data-theme` on <html> picks the colour set in app.css. "system" removes it so the OS setting decides. */
	private applyTheme() {
		if (!browser) return;
		if (this.theme === 'system') document.documentElement.removeAttribute('data-theme');
		else document.documentElement.dataset.theme = this.theme;
	}
}

export const prefs = new Preferences();
