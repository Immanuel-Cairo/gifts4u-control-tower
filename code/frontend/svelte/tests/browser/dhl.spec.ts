import { test, expect } from '@playwright/test';

test('DHL branding and the ordered chain remain visible during search and errors', async ({
	page,
	context
}) => {
	await page.goto('/dhl');
	const chain = page.getByRole('list', { name: 'Goederenketen van Hongkong naar de klant' });
	await expect(chain.locator('li')).toHaveCount(4);
	await expect(chain.locator('.chain-node strong')).toHaveText([
		'Hongkong',
		'Magazijn',
		'Printz',
		'Klant'
	]);
	await expect(chain.locator('.chain-link')).toHaveCount(3);
	await expect(page.locator('.dhl-masthead')).toHaveCSS('background-color', 'rgb(255, 204, 0)');
	await expect(page.getByRole('button', { name: 'Bekijk zendingen' })).toHaveCSS(
		'background-color',
		'rgb(212, 5, 17)'
	);
	await page.getByLabel('Ordernummer', { exact: true }).fill('1001');
	await page.getByRole('button', { name: 'Bekijk zendingen' }).click();
	await expect(page.getByRole('alert')).toContainText('geldige DHL-sessie');
	await expect(chain).toBeVisible();
	await context.addCookies([
		{ name: 'token', value: 'test-dhl-session', url: 'http://127.0.0.1:4187', httpOnly: true }
	]);
	await page.reload();
	await expect(page.getByRole('article')).toContainText('1000AA Amsterdam');
	await expect(page.getByRole('article')).toContainText('Verwachte levering · schatting');
	await expect(page.getByRole('article')).toContainText('20 december 2026 om 15:00');
	await expect(chain).toBeVisible();
	await page.getByLabel('Ordernummer', { exact: true }).fill('unknown');
	await page.getByRole('button', { name: 'Bekijk zendingen' }).click();
	await expect(page.getByText('Geen zendingen gevonden', { exact: false })).toBeVisible();
	await expect(chain).toBeVisible();
});

test('the mobile chain stays connected without overflowing the viewport', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto('/dhl');
	await expect(page.locator('.chain-stages')).toBeVisible();
	await expect(page.locator('.chain-link')).toHaveCount(3);
	await expect(page.locator('.chain-link').first()).toHaveCSS('border-left-width', '2px');
	expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
		true
	);
	await page.screenshot({ path: 'test-results/dhl-mobile.png', fullPage: true });
});

test('DHL styling stays inside DHL pages', async ({ page }) => {
	await page.goto('/dhl');
	await page.getByRole('link', { name: 'Control Tower' }).click();
	await expect(page.getByRole('heading', { name: 'Welcome to Controle Tower' })).toBeVisible();
	await expect(page.locator('.dhl-workspace')).toHaveCount(0);
	expect(
		await page.evaluate(() => getComputedStyle(document.body).getPropertyValue('--dhl-yellow'))
	).toBe('');
});
