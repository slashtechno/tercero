import { Capacitor } from '@capacitor/core';
import { dev } from '$app/environment';

/**
 * Starts the service worker, which keeps the app usable offline. A browser may refuse it (private windows, search engines).
 * The app then works without it, so a refusal is not an error. The native app has its files on the device and needs none.
 */
export function startOffline() {
	if (Capacitor.isNativePlatform() || !('serviceWorker' in navigator)) return;
	navigator.serviceWorker
		.register('/service-worker.js', { type: dev ? 'module' : 'classic' })
		.catch(() => {});
}
