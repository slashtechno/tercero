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
	await expect(page).toHaveURL('/');

	await page.goto('/c/demo/suggest');
	await page.getByRole('textbox', { name: 'Name' }).fill(placeName);
	await page.getByLabel('Category').selectOption({ label: 'Café' });
	await page.getByRole('button', { name: 'Wi-Fi Unknown' }).click();
	await page.getByRole('button', { name: 'Submit for review' }).click();
	await expect(page).toHaveURL('/c/demo');

	await page.goto('/staff');
	await page.getByRole('link', { name: /Demo City/ }).click();
	await page.getByRole('link', { name: new RegExp(placeName) }).click();
	await page.getByRole('button', { name: 'Approve & apply' }).click();
	await expect(page).toHaveURL(/\/staff\/[0-9a-f-]+$/);

	await page.goto('/c/demo');
	await page.getByRole('searchbox').fill(String(stamp));
	await expect(page.getByRole('link', { name: new RegExp(placeName) })).toBeVisible();
});
