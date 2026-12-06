import {defineConfig} from '@playwright/test';
export default defineConfig({testDir:'./browser',fullyParallel:true,workers:2,use:{browserName:'chromium',channel:process.env.PLAYWRIGHT_CHANNEL||undefined,trace:'retain-on-failure'}});
