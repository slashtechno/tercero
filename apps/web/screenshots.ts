// Takes the pictures in docs/screenshots (the README shows them) from the public pages of a running site.
// Usage, from the repo root: bun run screenshots [site]. It only reads, and needs no account.
import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { type BrowserContextOptions, chromium, type Page } from '@playwright/test';

const site = process.argv[2] ?? 'https://tercero.angad.me';
const city = '/c/princeton';
const place = `${city}/p/princeton-public-library`;
const outDir = resolve(import.meta.dirname, '../../docs/screenshots');

const desktop = { viewport: { width: 1280, height: 800 } };
const phone = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true };

const browser = await chromium.launch();

/** Runs in the page: fonts are in, map tiles have faded in and nothing is animating. */
const settled = () =>
	document.fonts.status === 'loaded' &&
	[...document.querySelectorAll<HTMLElement>('.leaflet-tile')].every(
		(t) => t.style.opacity === '1',
	) &&
	document.getAnimations().every((a) => a.playState !== 'running');

/** Opens a page, lets `act` press things on it, and returns the picture once it has settled. */
async function shoot(
	path: string,
	device: BrowserContextOptions,
	act?: (page: Page) => Promise<void>,
) {
	const context = await browser.newContext({
		...device,
		deviceScaleFactor: 2,
		locale: 'en-US',
		colorScheme: 'light',
		reducedMotion: 'reduce',
		serviceWorkers: 'block',
	});
	const page = await context.newPage();
	await page.goto(site + path);
	await page.locator('.leaflet-tile-loaded').first().waitFor();
	await act?.(page);
	await page.waitForFunction(settled);
	if (await page.locator('[data-sonner-toast]').count())
		throw new Error(
			`${path} shows a message: ${await page.locator('[data-sonner-toast]').first().innerText()}`,
		);
	const png = await page.screenshot();
	await context.close();
	return png;
}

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
