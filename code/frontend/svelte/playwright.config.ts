import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
	testDir: './tests/browser',
	use: { baseURL: 'http://127.0.0.1:4187', trace: 'retain-on-failure' },
	projects: [
		{
			name: 'chromium',
			use: { ...devices['Desktop Chrome'], channel: process.env.PLAYWRIGHT_CHANNEL }
		}
	],
	webServer: [
		{ command: 'node tests/fixtures/dhl-api.mjs', port: 4198, reuseExistingServer: false },
		{
			command: 'npm run preview -- --host 127.0.0.1 --port 4187 --strictPort',
			port: 4187,
			env: { GATEWAY_SERVICE_API_URL: 'http://127.0.0.1:4198' },
			reuseExistingServer: false
		}
	]
});
