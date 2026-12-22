import { expect, type Page, test } from '@playwright/test';

/**
 * The flows that must never break: member suggests a place → staff approves → it is public, and staff publish in one step.
 * Uses the dev auth provider. The root `e2e` script first runs `db:grant-admin e2e-admin --create-dev`.
 */
const stamp = Date.now();
const placeName = `E2E Café ${stamp}`;

const signIn = async (page: Page, name: string) => {
	await page.goto('/sign-in');
	await page.getByRole('textbox', { name: 'Name' }).fill(name);
	await page.getByRole('button', { name: 'Continue' }).click();
	await expect(page).toHaveURL(/\/(explore|c\/[^/]+)$/);
};

test('suggest → correct and approve → published', async ({ browser }) => {
	const member = await (await browser.newContext()).newPage();
	await signIn(member, `e2e-member-${stamp}-a`);
	await member.goto('/c/demo/suggest');
	await member.getByRole('textbox', { name: 'Name' }).fill(placeName);
	await member.getByLabel('Category').selectOption({ label: 'Café' });
	await member.getByRole('button', { name: 'Wi-Fi: unknown' }).click();
	// Weekly hours are rows of days; a day in no row is closed.
	await member.getByText('Opening hours').click();
	await member.getByRole('radio', { name: 'Set hours' }).click();
	await expect(member.getByText('Closed: Sat, Sun')).toBeVisible();
	await member.getByRole('button', { name: 'Sat', exact: true }).click();
	await expect(member.getByText('Closed: Sun')).toBeVisible();
	await member.getByRole('button', { name: /Add another period/ }).click();
	await expect(member.getByLabel(/opens/)).toHaveCount(2);
	// The pin was left at the community centre, so the form asks to confirm it. A place listed nearby asks again.
	member.on('dialog', (d) => d.accept());
	await member.getByRole('button', { name: 'Submit for review' }).click();
	await expect(member).toHaveURL('/c/demo');

	const admin = await (await browser.newContext()).newPage();
	await signIn(admin, 'e2e-admin');
	await admin.goto('/staff');
	await admin.getByRole('link', { name: new RegExp(placeName) }).click();
	await admin.getByRole('button', { name: 'Edit first' }).click();
	await admin.getByRole('button', { name: 'Edit address' }).click();
	await admin.getByRole('textbox', { name: 'Address' }).fill('1 Corrected Street');
	admin.on('dialog', (d) => d.accept());
	await admin.getByRole('button', { name: 'Approve with changes' }).click();
	await expect(admin).toHaveURL('/staff');

	// The member sees that it was changed, and an admin finds it on the member's page.
	await member.goto('/me?tab=suggestions');
	await expect(member.getByText('approved with changes').first()).toBeVisible();
	await admin.goto('/admin?tab=users');
	await admin.getByRole('searchbox', { name: 'Search users' }).fill(`e2e-member-${stamp}-a`);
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
	await admin.getByRole('button', { name: 'Show list' }).click();
	await expect(admin.getByRole('link', { name: new RegExp(placeName) })).toBeVisible();
});

test('staff add a place without review', async ({ page }) => {
	await signIn(page, 'e2e-admin');
	await page.goto('/c/demo/suggest');
	await page.getByRole('textbox', { name: 'Name' }).fill(`E2E Direct ${stamp}`);
	await page.getByLabel('Category').selectOption({ label: 'Café' });
	page.on('dialog', (d) => d.accept());
	await page.getByRole('button', { name: 'Publish place' }).click();
	await expect(page).toHaveURL(/\/c\/demo\/p\//);
	await expect(page.getByRole('heading', { name: `E2E Direct ${stamp}` })).toBeVisible();

	// Staff places across all communities (no community picked) must load.
	await page.goto('/staff?tab=places');
	await page.getByRole('searchbox', { name: 'Find a place' }).fill(String(stamp));
	await expect(page.getByRole('link', { name: new RegExp(`E2E Direct ${stamp}`) })).toBeVisible();
});

test('follow a community and confirm a place', async ({ page }) => {
	await page.goto('/sign-in');
	await page.getByRole('textbox', { name: 'Name' }).fill(`e2e-member-${stamp}`);
	await page.getByRole('button', { name: 'Continue' }).click();
	await expect(page).toHaveURL(/\/(explore|c\/[^/]+)$/);

	await page.goto('/c/demo/about');
	await page.getByRole('button', { name: 'Follow' }).click();
	await expect(page.getByRole('button', { name: 'Following' })).toBeVisible();

	await page.goto('/c/demo/p/dolores-park');
	await page.getByRole('button', { name: 'I was here, still accurate' }).click();
	await expect(page.getByText(/confirmed by \d+ (person|people) recently/)).toBeVisible();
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
	await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /^index/);
	const ld = JSON.parse(
		(await page.locator('script[type="application/ld+json"]').first().textContent()) ?? '{}',
	);
	expect(ld['@type']).toBe('LocalBusiness');

	await page.goto('/sign-in');
	await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);

	expect(await (await request.get('/robots.txt')).text()).toMatch(
		/Disallow: \/staff[\s\S]*Sitemap: .*\/sitemap\.xml/,
	);
	const sitemap = await (await request.get('/sitemap.xml')).text();
	expect(sitemap).toContain('/c/demo/p/dolores-park</loc>');
});
