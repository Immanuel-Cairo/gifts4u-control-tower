import assert from 'node:assert/strict';

const baseUrl = process.env.BASE_URL || 'http://localhost:4003';
const response = await fetch(new URL('/health', baseUrl), { signal: AbortSignal.timeout(5000) });
assert.equal(response.status, 200);
assert.deepEqual(await response.json(), { status: 'ok', service: 'dhl-service' });
console.log(`DHL API smoketest passed: ${baseUrl}/health`);
