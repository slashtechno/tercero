// Draws an Instagram story and post around a picture of the live app, into scratch/social (not in git).
// Usage, from the repo root: bun apps/web/social.ts [city] [site], for example: bun apps/web/social.ts "Fox Crossing"
import { mkdir, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { brand, slugify } from '@tercero/shared';
import { browser, phone, shoot } from './shoot.ts';

const city = slugify(process.argv.slice(2).find((arg) => !arg.startsWith('http')) ?? 'Princeton');
const root = resolve(import.meta.dirname, '../..');
const outDir = resolve(root, 'scratch/social');
const logo = await readFile(resolve(root, 'mobile/assets/logo.svg'), 'utf8');
const font = await readFile(
	resolve(
		import.meta.dirname,
		'node_modules/@fontsource-variable/atkinson-hyperlegible-next/files/atkinson-hyperlegible-next-latin-wght-normal.woff2',
	),
	'base64',
);

/**
 * `top` is where the text starts and `appTop` where the picture of the app starts. On a story, Instagram covers about
 * 250 px at the top, and the gap above the app is for the link sticker. A post has no link, so it shows the address.
 */
const formats = {
	'story.png': { height: 1920, top: 260, appTop: 740, line: '' },
	'post.png': { height: 1350, top: 70, appTop: 430, line: 'tercero.angad.me' },
};

await mkdir(outDir, { recursive: true });
for (const [name, { height, top, appTop, line }] of Object.entries(formats)) {
	// The app is drawn at twice its size, down to 80 px from the edge, so all of it shows, with the credit for the map.
	const viewport = { width: 390, height: (height - appTop - 80) / 2 };
	const app = (await shoot(`/c/${city}`, { ...phone, viewport })).toString('base64');
	const page = await browser.newPage({ viewport: { width: 1080, height } });
	await page.setContent(`<style>
		@font-face { font-family: Brand; src: url(data:font/woff2;base64,${font}); font-weight: 200 800 }
		body { margin: 0; background: #2f6f5e; color: #fff; font-family: Brand; text-align: center }
		header { position: absolute; top: ${top}px; width: 100% }
		.name { display: flex; justify-content: center; align-items: center; font-size: 44px; font-weight: 600 }
		.name svg { width: 84px }
		h1 { margin: 20px 0 0; font-size: 100px; line-height: 1.1; font-weight: 650; letter-spacing: -0.03em }
		p { margin: 16px 0 0; font-size: 40px; color: #dcebe5 }
		img { position: absolute; top: ${appTop}px; left: 150px; width: 780px; border-radius: 48px }
	</style>
	<header><div class="name">${logo}${brand.name}</div><h1>${brand.tagline}</h1><p>${line || 'Princeton, NJ and Wisconsin’s Fox Valley'}</p></header>
	<img src="data:image/png;base64,${app}">`);
	await page.evaluate(() => document.fonts.ready);
	await page.screenshot({ path: resolve(outDir, name) });
}
await browser.close();
console.log(`wrote ${Object.keys(formats).join(', ')} to ${outDir}`);
