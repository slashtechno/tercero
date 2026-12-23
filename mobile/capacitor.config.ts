import type { CapacitorConfig } from '@capacitor/cli';

/**
 * The native shell wraps the static SvelteKit build (BUILD_TARGET=capacitor). ios/ and android/ are generated
 * (git-ignored) by `bun run mobile:prepare`, which also applies native.yaml and the icons. Web-only changes need
 * just `bun run mobile:sync`. See docs/mobile.md.
 */
const config: CapacitorConfig = {
	appId: 'app.tercero',
	appName: 'Tercero',
	webDir: '../apps/web/build-capacitor',
	server: { appStartPath: '/c' }, // the last city, like the website's manifest
	ios: { contentInset: 'automatic' },
	plugins: {
		// The web app hides the splash once it has rendered (initNativeShell); this is the fallback.
		SplashScreen: { launchAutoHide: true, launchShowDuration: 1500, backgroundColor: '#2f6f5e' },
	},
};

export default config;
