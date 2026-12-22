import adapterNode from '@sveltejs/adapter-node';
import adapterStatic from '@sveltejs/adapter-static';
import adapterVercel from '@sveltejs/adapter-vercel';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';

/**
 * One codebase, three build targets (docs/architecture.md → "Build targets"):
 *   vercel    (default) SSR on Vercel
 *   node      SSR in Docker (Coolify / VPS)
 *   capacitor static SPA bundled into the iOS/Android app (no server code at all)
 */
const target = process.env.BUILD_TARGET ?? 'vercel';

const adapters = {
	vercel: () => adapterVercel({ runtime: 'nodejs24.x' }),
	node: () => adapterNode({ out: 'build' }),
	capacitor: () =>
		adapterStatic({
			pages: 'build-capacitor',
			assets: 'build-capacitor',
			fallback: 'index.html',
			strict: false,
		}),
};

if (!(target in adapters)) throw new Error(`Unknown BUILD_TARGET "${target}"`);

/** @type {import('@sveltejs/kit').Config} */
export default {
	preprocess: vitePreprocess(),
	kit: {
		adapter: adapters[target](),
		alias: { $features: 'src/lib/features', $ui: 'src/lib/ui' },
		env: { dir: '../../' }, // one .env at the repo root
		// An open tab asks this often whether a newer release is live (routes/+layout.svelte then loads it).
		version: { pollInterval: 5 * 60_000 },
		// The PWA service worker is for the website; the native app already has its files on the device.
		serviceWorker: { register: target !== 'capacitor' },
	},
};
