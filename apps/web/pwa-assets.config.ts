import { defineConfig, minimal2023Preset } from '@vite-pwa/assets-generator/config';

// Icons for the installed web app, made from one logo: `bun run pwa:icons`. Commit the result.
// The logo is a white mark on nothing, so every icon gets the brand colour (`--color-brand-strong` in app.css) behind it.
const background = '#1f4d40';
const flat = { fit: 'contain', background } as const;

export default defineConfig({
	headLinkOptions: { preset: '2023' },
	preset: {
		...minimal2023Preset,
		// Full-colour icons for every size the manifest lists. The transparent set is not used.
		transparent: { sizes: [], favicons: [] },
		maskable: { ...minimal2023Preset.maskable, sizes: [192, 512], resizeOptions: flat },
		apple: { ...minimal2023Preset.apple, resizeOptions: flat },
	},
	images: ['../../mobile/assets/logo.svg'],
});
