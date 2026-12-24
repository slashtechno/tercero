import {
	defaultAssetName,
	defineConfig,
	minimal2023Preset,
} from '@vite-pwa/assets-generator/config';

// Icons for the installed web app and the picture for shared links, made from one logo: `bun run pwa:icons`.
// Commit the result.
// The logo is a white mark on nothing, so every icon gets the brand colour (`--color-brand-strong` in app.css) behind it.
const background = '#1f4d40';
const flat = { fit: 'contain', background } as const;

/** The picture for a shared link. Same size as `shareSize` in `lib/seo/site.ts`. */
const share = { width: 1200, height: 630 };

export default defineConfig({
	headLinkOptions: { preset: '2023' },
	preset: {
		...minimal2023Preset,
		// Full-colour icons for every size the manifest lists. The transparent set is not used.
		transparent: { sizes: [], favicons: [] },
		maskable: { ...minimal2023Preset.maskable, sizes: [192, 512, share], resizeOptions: flat },
		apple: { ...minimal2023Preset.apple, resizeOptions: flat },
		assetName: (type, size) =>
			size.width === share.width ? 'share.png' : defaultAssetName(type, size),
	},
	images: ['../../mobile/assets/logo.svg'],
});
