// Takes the pictures in docs/screenshots (the README shows them) from the public pages of a running site.
// Usage, from the repo root: bun apps/web/screenshots.ts [site]. It only reads, and needs no account.
import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import type { Page } from '@playwright/test';
import { browser, phone, shoot } from './shoot.ts';

const city = '/c/princeton';
const place = `${city}/p/princeton-public-library`;
const outDir = resolve(import.meta.dirname, '../../docs/screenshots');

const desktop = { viewport: { width: 1280, height: 800 } };

/** Puts phone pictures side by side on the brand colour. */
async function sideBySide(pictures: Buffer[]) {
	const page = await browser.newPage({
		viewport: { width: 1440, height: 960 },
		deviceScaleFactor: 2,
	});
	const images = pictures.map((p) => `<img src="data:image/png;base64,${p.toString('base64')}">`);
	await page.setContent(`<style>
		body { margin: 0; height: 100vh; display: flex; justify-content: center; align-items: center; gap: 48px; background: #2f6f5e }
		img { width: 390px; border-radius: 36px }
	</style>${images.join('')}`);
	return page.screenshot();
}

const openFilters = (page: Page) => page.getByRole('button', { name: 'Filters' }).click();

const pictures = {
	'city.png': await shoot(city, desktop),
	'place.png': await shoot(place, desktop),
	'phones.png': await sideBySide([
		await shoot(city, phone),
		await shoot(`${city}?has=wifi&has=restroom`, phone, openFilters),
		await shoot(place, phone),
	]),
};
await browser.close();

await mkdir(outDir, { recursive: true });
for (const [name, png] of Object.entries(pictures)) await Bun.write(resolve(outDir, name), png);
console.log(`wrote ${Object.keys(pictures).join(', ')} to ${outDir}`);
