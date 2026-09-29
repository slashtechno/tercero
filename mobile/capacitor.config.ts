import type { CapacitorConfig } from '@capacitor/cli';

/**
 * The native shell wraps the static SvelteKit build (BUILD_TARGET=capacitor).
 * Native folders (ios/, android/) are generated with `bun run add:ios|add:android` and git-ignored
 * until you decide to commit them (see docs/mobile.md).
 */
const config: CapacitorConfig = {
	appId: 'app.tercero',
	appName: 'Tercero',
	webDir: '../apps/web/build-capacitor',
	server: { androidScheme: 'https' },
	ios: { contentInset: 'automatic' },
};

export default config;
