import { expect, test } from '@playwright/test';

/**
 * The one flow that must never break: member suggests a place → staff approves → it is public.
 * Uses the dev auth provider. The root `e2e` script first runs `db:grant-admin e2e-admin --create-dev`.
 */
const stamp = Date.now();
const placeName = `E2E Café ${stamp}`;

test('suggest → approve → published', async ({ page }) => {
	await page.goto('/sign-in');
	await page.getByRole('textbox', { name: 'Name' }).fill('e2e-admin');
	await page.getByRole('button', { name: 'Continue' }).click();
	await expect(page).toHaveURL(/\/(explore|c\/[^/]+)$/);

	await page.goto('/c/demo/suggest');
	await page.getByRole('textbox', { name: 'Name' }).fill(placeName);
	await page.getByLabel('Category').selectOption({ label: 'Café' });
	await page.getByText('Facilities').click();
	await page.getByRole('radiogroup', { name: 'Wi-Fi' }).getByRole('radio', { name: 'Yes' }).click();
	// Weekly hours are rows of days; a day in no row is closed.
	await page.getByText('Opening hours').click();
	await page.getByRole('radio', { name: 'Set hours' }).click();
	await expect(page.getByText('Closed: Sat, Sun')).toBeVisible();
	await page.getByRole('button', { name: 'Sat', exact: true }).click();
	await expect(page.getByText('Closed: Sun')).toBeVisible();
	await page.getByRole('button', { name: /Add another period/ }).click();
	await expect(page.getByLabel(/opens/)).toHaveCount(2);
	// The pin was left at the community centre, so the form asks to confirm it.
	page.once('dialog', (d) => d.accept());
	await page.getByRole('button', { name: 'Submit for review' }).click();
	await expect(page).toHaveURL('/c/demo');

	await page.goto('/staff');
	await page.getByRole('link', { name: new RegExp(placeName) }).click();
	await page.getByRole('button', { name: 'Approve & apply' }).click();
	await expect(page).toHaveURL('/staff');

	await page.goto('/c/demo');
	await page.getByRole('searchbox').fill(String(stamp));
	await expect(page.getByRole('link', { name: new RegExp(placeName) })).toBeVisible();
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
