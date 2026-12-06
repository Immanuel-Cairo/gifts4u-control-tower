import { test, expect } from '@playwright/test';

test('a planner saves daily demand and sees 120 minus 100 as a shortage of 20', async ({
	page,
	context
}) => {
	await context.addCookies([
		{ name: 'token', value: 'test-dhl-session', url: 'http://127.0.0.1:4187', httpOnly: true }
	]);
	await page.goto('/dhl/capaciteit?date=2026-12-24');
	await expect(
		page.getByText('Voor deze datum is nog geen planning', { exact: false })
	).toBeVisible();
	await page.getByLabel('Geplande zendingen', { exact: true }).fill('120');
	await page.getByLabel('Beschikbare capaciteit', { exact: true }).fill('100');
	await page.getByRole('button', { name: 'Planning opslaan' }).click();
	await expect(page.getByText('De capaciteitsplanning is opgeslagen.')).toBeVisible();
	await expect(page.getByText('Er is ruimte nodig voor 20 extra zendingen.')).toBeVisible();
	await expect(page.locator('.capacity-figures dd')).toHaveText(['120', '100', '20']);
	await expect(
		page.getByRole('list', { name: 'Goederenketen van Hongkong naar de klant' })
	).toBeVisible();
	await page.screenshot({ path: 'test-results/dhl-capacity-desktop.png', fullPage: true });
	await page.getByLabel('Beschikbare capaciteit', { exact: true }).fill('130');
	await page.getByRole('button', { name: 'Planning opslaan' }).click();
	await expect(page.locator('.capacity-figures dd')).toHaveText(['120', '130', '0']);
	await page.getByLabel('Datum', { exact: true }).fill('2026-12-25');
	await page.getByRole('button', { name: 'Bekijk capaciteit' }).click();
	await expect(
		page.getByText('Voor deze datum is nog geen planning', { exact: false })
	).toBeVisible();
});

test('unauthenticated users cannot edit planning and the mobile layout stays inside the page', async ({
	page
}) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto('/dhl/capaciteit?date=2026-12-24');
	await expect(page.getByRole('alert')).toContainText('geldige DHL-sessie');
	await expect(page.getByRole('button', { name: 'Planning opslaan' })).toHaveCount(0);
	expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
		true
	);
});
