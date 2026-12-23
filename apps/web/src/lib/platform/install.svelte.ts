// Installing the website as an app. Chrome and Edge hand the page their own install dialog, once, soon after it loads, so
// the root layout imports this file. Safari, and Firefox on Android, have no such dialog: there the person follows steps.

import { Capacitor } from '@capacitor/core';
import { type InstallStep, installSteps } from './install-steps.ts';

/** Chromium only, so TypeScript's DOM types do not have it. */
type InstallPrompt = Event & { prompt(): Promise<{ outcome: 'accepted' | 'dismissed' }> };

const isInstalled = () =>
	Capacitor.isNativePlatform() ||
	matchMedia('(display-mode: standalone)').matches ||
	(navigator as Navigator & { standalone?: boolean }).standalone === true;

class Install {
	private prompt = $state.raw<InstallPrompt | null>(null);
	private started = $state(false);
	/** What to do in a browser without a dialog. */
	steps = $state.raw<InstallStep[]>([]);
	/** Whether the steps are on screen (InstallGuide). */
	guideOpen = $state(false);

	constructor() {
		if (typeof window === 'undefined') return;
		addEventListener('beforeinstallprompt', (e) => {
			e.preventDefault(); // no banner from the browser over the page; the *Install* tab asks instead
			this.prompt = e as InstallPrompt;
		});
		addEventListener('appinstalled', () => (this.prompt = null));
	}

	/** Call it once the page is live: the server cannot know the browser, and its HTML must match the first render. */
	start() {
		this.started = true;
		if (!isInstalled())
			this.steps = installSteps(navigator.userAgent, navigator.maxTouchPoints > 1);
	}
	/** False where the browser cannot install the site, and in the installed app. */
	get available() {
		return this.started && (this.prompt !== null || this.steps.length > 0);
	}
	/** Opens the browser's dialog, or our steps. The dialog can be used once; the browser sends a new one after a no. */
	ask = () => {
		if (!this.prompt) {
			this.guideOpen = true;
			return;
		}
		this.prompt.prompt();
		this.prompt = null;
	};
}
export const install = new Install();
