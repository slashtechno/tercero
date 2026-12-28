import { type Browser, type BrowserContext, expect, type Page, test } from '@playwright/test';

/**
 * The flows that must never break: member suggests a place → staff approves → it is public, and staff publish in one step.
 * Uses the dev auth provider. The root `e2e` script first runs `db:grant-admin e2e-admin --create-dev`.
 */
const stamp = Date.now();
const placeName = `E2E Café ${stamp}`;

/** Dolores Park, in the demo city of the seed data. */
const PARK = { latitude: 37.7596, longitude: -122.4269 };

/** Errors that no code caught, on any page of the running test. A person sees each one as a red message. */
const uncaught: string[] = [];
const watch = (context: BrowserContext) =>
	context.on('weberror', (e) => uncaught.push(e.error().stack ?? e.error().message));
test.beforeEach(({ context }) => {
	uncaught.length = 0;
	watch(context);
});
test.afterEach(() => expect(uncaught).toEqual([]));

/** A page for one more person, with their own sign-in. */
const newPerson = async (browser: Browser) => {
	const context = await browser.newContext();
	watch(context);
	return context.newPage();
};

const signIn = async (page: Page, name: string) => {
	await page.goto('/sign-in');
	await page.getByRole('textbox', { name: 'Name' }).fill(name);
	await page.getByRole('button', { name: 'Continue' }).click();
	await expect(page).not.toHaveURL(/sign-in/);
};

/** Sends the place form. The pin was left where it started, so it asks; a listed place at the same spot asks again. */
const sendUnplaced = async (page: Page, button: string) => {
	await page.getByRole('button', { name: button }).click();
	await page.getByRole('button', { name: 'Yes, keep it there' }).click();
	const addMine = page.getByRole('button', { name: 'No, add mine' });
	await addMine.click({ timeout: 5_000 }).catch(() => {});
};

test('suggest → correct and approve → published', async ({ browser }) => {
	const member = await newPerson(browser);
	await signIn(member, `e2e-member-${stamp}-a`);
	await member.goto('/add?city=demo');
	await member.getByRole('textbox', { name: 'Name' }).fill(placeName);
	await member.getByLabel('Category').selectOption({ label: 'Café' });
	await member.getByText('What is it like?').click();
	await member.getByRole('button', { name: 'Wi-Fi: unknown' }).click();
	// Weekly hours are rows of days; a day in no row is closed.
	await member.getByText('Opening hours').click();
	await member.getByRole('radio', { name: 'Set hours' }).click();
	await expect(member.getByText('Closed: Sat, Sun')).toBeVisible();
	await member.getByRole('button', { name: 'Sat', exact: true }).click();
	await expect(member.getByText('Closed: Sun')).toBeVisible();
	await member.getByRole('button', { name: /Add another period/ }).click();
	await expect(member.getByLabel(/opens/)).toHaveCount(2);
	await sendUnplaced(member, 'Send for review');
	await expect(member).toHaveURL('/c/demo');

	const admin = await newPerson(browser);
	await signIn(admin, 'e2e-admin');
	await admin.goto('/staff');
	await admin.getByRole('link', { name: new RegExp(placeName) }).click();
	await admin.getByRole('button', { name: 'Edit and approve' }).click();
	await admin.getByRole('button', { name: 'Edit address' }).click();
	await admin.getByRole('textbox', { name: 'Address' }).fill('1 Corrected Street');
	await admin.getByRole('button', { name: 'Approve with changes' }).click();
	// The member never moved the pin, so the moderator is asked about it too.
	await admin.getByRole('button', { name: 'Yes, keep it there' }).click();
	await expect(admin.getByText('Approved with your changes')).toBeVisible();

	// The member sees that it was changed, and an admin finds it on the member's page.
	await member.goto('/me');
	await expect(member.getByText('Approved with changes').first()).toBeVisible();
	await admin.goto('/admin?tab=users');
	await admin.getByRole('searchbox', { name: 'Search people' }).fill(`e2e-member-${stamp}-a`);
	await admin.getByRole('link', { name: new RegExp(`e2e-member-${stamp}-a`) }).click();
	await admin.getByRole('link', { name: new RegExp(placeName) }).click();
	await expect(admin.getByText('1 Corrected Street')).toBeVisible();

	await admin.goto('/c/demo');
	await admin.getByRole('searchbox').fill(String(stamp));
	// The map is the default view on a phone, so open the list to read the result. One pin means the page is interactive and the search applied.
	await expect(admin.locator('.leaflet-marker-icon')).toHaveCount(1);
	// Tapping the pin opens a preview card with a link to the place.
	await admin.locator('.leaflet-marker-icon').click();
	await expect(admin.getByRole('link', { name: new RegExp(placeName) })).toBeVisible();
	await admin.getByRole('button', { name: /^List: 1 in/ }).click();
	await expect(admin.getByRole('link', { name: new RegExp(placeName) })).toBeVisible();
});

test('staff add a place without review', async ({ page }) => {
	await signIn(page, 'e2e-admin');
	await page.goto('/add?city=demo');
	await page.getByRole('textbox', { name: 'Name' }).fill(`E2E Direct ${stamp}`);
	await page.getByLabel('Category').selectOption({ label: 'Café' });
	await sendUnplaced(page, 'Publish place');
	await expect(page).toHaveURL(/\/c\/demo\/p\//);
	await expect(page.getByRole('heading', { name: `E2E Direct ${stamp}` })).toBeVisible();

	// They can also send a change for review instead of saving it.
	await page.getByRole('link', { name: 'Edit', exact: true }).click();
	await page.getByRole('textbox', { name: 'Name' }).fill(`E2E Direct ${stamp} renamed`);
	await page.getByRole('button', { name: 'Send as a suggestion' }).click();
	await expect(
		page.getByRole('heading', { name: `E2E Direct ${stamp}`, exact: true }),
	).toBeVisible();
	await page.goto('/staff');
	await expect(page.getByRole('link', { name: new RegExp(`E2E Direct ${stamp}`) })).toBeVisible();

	// Staff places across all cities (none picked) must load.
	await page.goto('/staff?tab=places');
	await page.getByRole('searchbox', { name: 'Find a place' }).fill(String(stamp));
	await expect(page.getByRole('link', { name: new RegExp(`E2E Direct ${stamp}`) })).toBeVisible();
});

test('confirm a place', async ({ page }) => {
	await signIn(page, `e2e-member-${stamp}`);

	await page.goto('/c/demo/p/dolores-park');
	await page.getByRole('button', { name: 'I was here, still accurate' }).click();
	await expect(page.getByText(/by \d+ (person|people) recently/)).toBeVisible();
});

test('a visitor saves a place: sign in, and it is saved', async ({ page }) => {
	await page.goto('/c/demo/p/dolores-park');
	await page.getByRole('button', { name: 'Save', exact: true }).click();
	await expect(page.getByRole('heading', { name: 'Sign in to save places' })).toBeVisible();
	await page.getByRole('textbox', { name: 'Name' }).fill(`e2e-member-${stamp}-b`);
	await page.getByRole('button', { name: 'Continue' }).click();
	await expect(page.getByRole('button', { name: 'Saved', exact: true })).toBeVisible();
	await page.goto('/saved');
	await expect(page.getByRole('link', { name: /Dolores/ })).toBeVisible();
});

test('the link to ask for a city says why, and opens the search after sign-in', async ({
	page,
}) => {
	await page.goto('/request-city');
	const dialog = page.getByRole('dialog', { name: 'Ask for a city' });
	await dialog.getByRole('link', { name: 'Sign in' }).click();
	await page.getByRole('textbox', { name: 'Name' }).fill(`e2e-member-${stamp}-ask`);
	await page.getByRole('button', { name: 'Continue' }).click();
	await expect(dialog.getByRole('searchbox')).toBeVisible();
	await dialog.getByRole('button', { name: 'Close' }).click();
	await expect(dialog).toBeHidden();
	await expect(page).not.toHaveURL(/request-city/);
});

test('the address decides the city, and moving the map inside it keeps the list', async ({
	page,
	request,
	context,
}) => {
	// Without a city the app asks, and never picks one.
	await page.goto('/');
	await expect(page.getByRole('heading', { name: 'Where are you looking?' })).toBeVisible();
	await page.goto('/add');
	await expect(page).toHaveURL('/about');

	// The server sends a city's places in the HTML, for search engines.
	expect(await (await request.get('/c/demo')).text()).toContain('/c/demo/p/dolores-park');

	await page.setViewportSize({ width: 1280, height: 850 });
	await page.goto('/c/demo');
	const park = page.getByRole('link', { name: /Dolores/ });
	await expect(page.locator('.leaflet-marker-icon').first()).toBeVisible();
	const map = await page.locator('.leaflet-container').boundingBox();
	if (!map) throw new Error('The map has no size');
	await page.mouse.move(map.x + 400, map.y + 300);
	await page.mouse.down();
	await page.mouse.move(map.x + 50, map.y + 50, { steps: 5 });
	await page.mouse.up();
	await expect(park).toBeVisible();
	await page.getByRole('searchbox').fill('dolores');
	await expect(page).toHaveURL(/\/c\/demo\?q=dolores/);
	await expect(page.getByText('1 place', { exact: true })).toBeVisible();

	// The Places tab, and the installed app, return to the last city. The landing page stays the landing page.
	await page.goto('/c');
	await expect(page).toHaveURL('/c/demo');
	await page.goto('/saved');
	await page.getByRole('link', { name: 'Places' }).click();
	await expect(page).toHaveURL('/c/demo');
	await expect(park).toBeVisible();

	// "Near me" opens the closest city, also from outside it. The exact position never leaves the device.
	const asked: string[] = [];
	page.on('request', (r) => asked.push(r.url()));
	await context.grantPermissions(['geolocation']);
	await context.setGeolocation({ ...PARK, latitude: PARK.latitude + 0.40004 });
	await page.goto('/');
	await expect(page).toHaveURL('/');
	// Pressed again if the page was not interactive yet.
	await expect(async () => {
		await page.getByRole('button', { name: 'Near me' }).click();
		await expect(page).toHaveURL(/\/c\/demo$/, { timeout: 3_000 });
	}).toPass();
	await expect(page.getByText(/The closest are in Demo City/)).toBeVisible();
	await expect(park).toBeVisible();
	expect(asked.some((url) => /near=/.test(url))).toBe(true);
	expect(asked.filter((url) => /near=[^&]*\d\.\d{4}/.test(decodeURIComponent(url)))).toEqual([]);

	// The list opened directly on a phone, where the map never had a size.
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto('/c/demo?view=list&q=dolores');
	await expect(park).toBeVisible();

	// Signed in, the site opens in the last city.
	await signIn(page, `e2e-member-${stamp}-city`);
	await page.goto('/');
	await expect(page).toHaveURL('/c/demo');
	// *About* has its own address, so a reload shows the same page.
	await page.goto('/saved');
	await page.getByRole('link', { name: /^About/ }).click();
	await expect(page).toHaveURL('/about');
	await page.reload();
	await expect(page).toHaveURL('/about');
	await expect(page.getByRole('button', { name: 'Near me' })).toBeVisible();
});

test('search engines get tags, structured data, robots and a sitemap', async ({
	page,
	request,
}) => {
	await page.goto('/c/demo/p/dolores-park');
	await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
		'href',
		/\/c\/demo\/p\/dolores-park$/,
	);
	await expect(page.locator('meta[property="og:title"]')).toHaveAttribute('content', /Dolores/);
	await expect(page.locator('meta[name="twitter:title"]')).toHaveAttribute('content', /Dolores/);
	await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
		'content',
		/\/c\/demo\/p\/dolores-park\/share\.png$/,
	);
	await expect(page.locator('meta[property="og:image:alt"]')).toHaveAttribute('content', /.+/);
	for (const path of ['/c/demo', '/c/demo/p/dolores-park']) {
		const card = await request.get(`${path}/share.png`, { maxRedirects: 0 });
		expect(card.status()).toBe(200);
		expect(card.headers()['content-type']).toBe('image/png');
	}
	await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /^index/);
	const ld = JSON.parse(
		(await page.locator('script[type="application/ld+json"]').first().textContent()) ?? '{}',
	);
	expect(ld['@type']).toBe('LocalBusiness');

	await page.goto('/sign-in');
	await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);

	const missing = await request.get('/c/no-such-city');
	expect(missing.status()).toBe(404);
	expect(await missing.text()).toContain('<title>Nothing here');

	expect(await (await request.get('/robots.txt')).text()).toMatch(
		/Disallow: \/staff[\s\S]*Sitemap: .*\/sitemap\.xml/,
	);
	const sitemap = await (await request.get('/sitemap.xml')).text();
	expect(sitemap).toContain('/c/demo/p/dolores-park</loc>');
});
