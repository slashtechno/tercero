import { Capacitor } from '@capacitor/core';
import { brand } from '@tercero/shared/brand';

/** URL scheme registered in Info.plist / AndroidManifest: tercero://c/demo opens /c/demo. */
export const APP_SCHEME = brand.slug;

/** Light text in the phone's status bar on a dark page, dark text on a light one. No-op on the web. */
export async function matchStatusBar(dark: boolean) {
	if (!Capacitor.isNativePlatform()) return;
	const { StatusBar, Style } = await import('@capacitor/status-bar');
	await StatusBar.setStyle({ style: dark ? Style.Dark : Style.Light }).catch(() => {});
}

/**
 * Native-only wiring, called once from the root layout. No-op on the web.
 * - hides the splash once the first screen has rendered
 * - Android back button walks history, and leaves the app from the home screen
 * - tercero:// links (and https links, once app links are configured) navigate inside the app
 */
export async function initNativeShell(navigate: (path: string) => void) {
	if (!Capacitor.isNativePlatform()) return;
	// Imported lazily so the web/SSR bundles never evaluate native plugin code.
	const [{ App }, { SplashScreen }] = await Promise.all([
		import('@capacitor/app'),
		import('@capacitor/splash-screen'),
	]);
	await SplashScreen.hide();
	App.addListener('backButton', ({ canGoBack }) => {
		if (canGoBack) history.back();
		else App.exitApp();
	});
	const open = (url: string) => {
		const u = new URL(url);
		// tercero://c/demo → host "c", path "/demo"; https://site/c/demo → path "/c/demo".
		const path = u.protocol === `${APP_SCHEME}:` ? `/${u.host}${u.pathname}` : u.pathname;
		navigate(`${path}${u.search}`);
	};
	App.addListener('appUrlOpen', ({ url }) => open(url));
	// A link that launched the app from closed arrived before the listener existed.
	const launch = await App.getLaunchUrl();
	if (launch?.url) open(launch.url);
}
