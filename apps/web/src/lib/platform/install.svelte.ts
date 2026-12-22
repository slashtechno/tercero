// Installing the website as an app. Chrome and Edge hand the page their own install dialog, once, soon after it loads, so
// the root layout imports this file. Safari, and Firefox on Android, have no such dialog: there the person follows steps.

import { installSteps } from './install-steps.ts';

/** Chromium only, so TypeScript's DOM types do not have it. */
type InstallPrompt = Event & { prompt(): Promise<{ outcome: 'accepted' | 'dismissed' }> };

const isInstalled = () =>
	matchMedia('(display-mode: standalone)').matches ||
	(navigator as Navigator & { standalone?: boolean }).standalone === true;

class Install {
	private prompt = $state.raw<InstallPrompt | null>(null);

	constructor() {
		if (typeof window === 'undefined') return;
		addEventListener('beforeinstallprompt', (e) => {
			e.preventDefault(); // no banner from the browser over the page; the button in Settings asks instead
			this.prompt = e as InstallPrompt;
		});
		addEventListener('appinstalled', () => (this.prompt = null));
	}

	/** The browser has its own dialog ready. */
	get ready() {
		return this.prompt !== null;
	}
	/** The steps to show when it has none. Null also when the app is already installed and open. */
	get steps() {
		return isInstalled() ? null : installSteps(navigator.userAgent, navigator.maxTouchPoints > 1);
	}
	/** Opens the browser's dialog. It can be used once; the browser sends a new one if the person says no. */
	async ask() {
		const prompt = this.prompt;
		this.prompt = null;
		await prompt?.prompt();
	}
}
export const install = new Install();
