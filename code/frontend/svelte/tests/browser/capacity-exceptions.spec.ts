import { test, expect } from '@playwright/test';

test('a shortage keeps its original snapshot and remains pending until Control Tower acknowledges', async ({
	page,
	context
}) => {
	await context.addCookies([
		{ name: 'token', value: 'test-dhl-session', url: 'http://127.0.0.1:4187', httpOnly: true }
	]);
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto('/dhl/capaciteit?date=2026-12-26');
	await page.getByLabel('Geplande zendingen', { exact: true }).fill('120');
	await page.getByLabel('Beschikbare capaciteit', { exact: true }).fill('100');
	await page.getByRole('button', { name: 'Planning opslaan' }).click();
	await page.getByLabel('Eigenaar', { exact: true }).fill('DHL transportplanner');
	await page
		.getByLabel('Vervolgactie', { exact: true })
		.fill('Extra transport voor 20 zendingen regelen');
	await page.getByRole('button', { name: 'Tekort melden', exact: true }).click();
	const report = page.getByRole('region', { name: 'Tekortmelding voor 2026-12-26' });
	await expect(report).toContainText('120 gepland, 100 beschikbaar, tekort 20');
	await expect(report).toContainText('wacht op bevestiging');
	await expect(page.getByRole('button', { name: 'Tekort melden', exact: true })).toHaveCount(0);
	await page.reload();
	await expect(report).toHaveCount(1);
	await expect(report).toContainText('DHL transportplanner');
	await page.screenshot({ path: 'test-results/dhl-exception-mobile.png', fullPage: true });
	expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
		true
	);
	await page.getByRole('button', { name: 'Opnieuw versturen' }).click();
	await expect(report).toContainText('Bevestigd door Control Tower');
	await expect(page.getByRole('button', { name: 'Opnieuw versturen' })).toHaveCount(0);
	await page.getByLabel('Beschikbare capaciteit', { exact: true }).fill('140');
	await page.getByRole('button', { name: 'Planning opslaan' }).click();
	await expect(page.locator('.capacity-figures dd')).toHaveText(['120', '140', '0']);
	await expect(report).toContainText('120 gepland, 100 beschikbaar, tekort 20');
	await expect(
		page.getByRole('list', { name: 'Goederenketen van Hongkong naar de klant' })
	).toBeVisible();
});
