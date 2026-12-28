// Takes a picture of a page of a running site. `screenshots.ts` and `social.ts` use it. The site is the argument that starts with `http`.
import { type BrowserContextOptions, chromium, type Page } from '@playwright/test';

export const site =
	process.argv.find((arg) => arg.startsWith('http')) ?? 'https://tercero.angad.me';

export const phone = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true };

export const browser = await chromium.launch();

/** Runs in the page: fonts are in, map tiles have faded in and nothing is animating. */
const settled = () =>
	document.fonts.status === 'loaded' &&
	[...document.querySelectorAll<HTMLElement>('.leaflet-tile')].every(
		(t) => t.style.opacity === '1',
	) &&
	document.getAnimations().every((a) => a.playState !== 'running');

/** Opens a page, lets `act` press things on it, and returns the picture once it has settled. */
export async function shoot(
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
	const answer = await page.goto(site + path);
	if (!answer?.ok()) throw new Error(`${site}${path} answered ${answer?.status()}`);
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
