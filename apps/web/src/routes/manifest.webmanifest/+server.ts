import { brand } from '@tercero/shared';

// Served from code so the name comes from brand.ts. The icons are generated (`bun run pwa:icons`).
// The colour is the page background (`--color-canvas` in app.css), so the launch screen matches the first screen.
// The icons are full-colour and full-bleed, so they serve as both ordinary and maskable icons.
const icon = (size: number, purpose: 'any' | 'maskable') => ({
	src: `/maskable-icon-${size}x${size}.png`,
	type: 'image/png',
	sizes: `${size}x${size}`,
	purpose,
});

export const GET = () =>
	new Response(
		JSON.stringify({
			name: brand.name,
			short_name: brand.name,
			description: brand.description,
			id: '/',
			start_url: '/c', // the last city, not the landing page
			scope: '/',
			display: 'standalone',
			background_color: '#f2f4f1',
			theme_color: '#f2f4f1',
			icons: [192, 512].flatMap((s) => [icon(s, 'any'), icon(s, 'maskable')]),
		}),
		{
			headers: {
				'content-type': 'application/manifest+json',
				'cache-control': 'public, max-age=3600',
			},
		},
	);
