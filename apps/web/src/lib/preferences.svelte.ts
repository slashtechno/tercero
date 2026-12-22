// Per-device display settings (units, theme). Saved in this browser only; they do not follow the account.
// To add a setting: add a field to `Prefs` and `defaults()`, then a control in features/profile/Appearance.svelte.
import { type DistanceUnits, defaultUnits, distanceUnits } from '@tercero/shared';
import { browser } from '$app/environment';
import { matchStatusBar } from './platform/native-shell.ts';
import { PREFS_KEY } from './prefs-key.ts';

export const themes = ['system', 'light', 'dark'] as const;
export type Theme = (typeof themes)[number];
type Prefs = { units: DistanceUnits; theme: Theme };

const defaults = (): Prefs => ({
	units: defaultUnits(browser ? navigator.language : undefined),
	theme: 'system',
});

function load(): Prefs {
	const base = defaults();
	if (!browser) return base;
	try {
		const saved = JSON.parse(localStorage.getItem(PREFS_KEY) ?? '{}') as Partial<Prefs>;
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
	}

	set<K extends keyof Prefs>(key: K, value: Prefs[K]) {
		(this as Prefs)[key] = value;
		try {
			localStorage.setItem(PREFS_KEY, JSON.stringify({ units: this.units, theme: this.theme }));
		} catch {}
		if (key === 'theme') this.applyTheme();
	}

	/**
	 * Sets `data-theme` on <html> to "light" or "dark" (the OS answer when the choice is "system") and matches the
	 * browser's theme colour and the phone's status bar to the page. Runs again when the OS switches while "system" is chosen.
	 */
	applyTheme() {
		if (!browser) return;
		const dark = this.theme === 'dark' || (this.theme === 'system' && osDark.matches);
		document.documentElement.dataset.theme = dark ? 'dark' : 'light';
		const colour = getComputedStyle(document.documentElement)
			.getPropertyValue('--color-canvas')
			.trim();
		document.querySelector('meta[name="theme-color"]')?.setAttribute('content', colour);
		matchStatusBar(dark);
	}
}

const osDark = browser
	? matchMedia('(prefers-color-scheme: dark)')
	: ({ matches: false } as MediaQueryList);
export const prefs = new Preferences();
prefs.applyTheme();
osDark.addEventListener?.('change', () => prefs.applyTheme());
