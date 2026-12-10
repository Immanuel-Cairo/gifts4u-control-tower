import { execFileSync } from 'node:child_process';
import type { Server } from 'node:http';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { createPrismaClient } from '../src/lib/prisma.js';

let directory: string;
let client: ReturnType<typeof createPrismaClient>;
let server: Server;
let baseUrl: string;

function deployMigrations(databaseUrl: string) {
	const env = { ...process.env, DATABASE_URL: databaseUrl };
	execFileSync(process.execPath, ['scripts/prepare-database.js'], { env, stdio: 'pipe' });
	execFileSync(
		process.execPath,
		[resolve('node_modules/prisma/build/index.js'), 'migrate', 'deploy'],
		{ env, stdio: 'pipe', timeout: 60000 }
	);
}

beforeAll(async () => {
	directory = await mkdtemp(join(tmpdir(), 'hongkong-service-test-'));
	const databaseUrl = `file:${join(directory, 'import.sqlite').replaceAll('\\', '/')}`;
	deployMigrations(databaseUrl);

	client = createPrismaClient(databaseUrl);
	await client.$connect();

	await new Promise<void>((resolveServer) => {
		server = createApp(client).listen(0, '127.0.0.1', resolveServer);
	});
	const address = server.address();
	if (!address || typeof address === 'string') {
		throw new Error('Could not determine the test server port');
	}
	baseUrl = `http://127.0.0.1:${address.port}`;
}, 60000);

afterAll(async () => {
	if (server) {
		await new Promise<void>((resolveServer, reject) => {
			server.close((error) => (error ? reject(error) : resolveServer()));
		});
	}
	await client?.$disconnect();
	if (directory) await rm(directory, { recursive: true, force: true });
});

it('registers and lists a traceable import shipment', async () => {
	const response = await fetch(`${baseUrl}/import/shipments`, {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({
			supplier: 'Supplier HK Ltd',
			shipmentReference: 'HK-204',
			lines: [{ sku: 'MOK-01', quantity: 500 }]
		})
	});

	expect(response.status).toBe(201);
	const result = await response.json();
	expect(result.data).toMatchObject({
		supplier: 'Supplier HK Ltd',
		shipmentReference: 'HK-204',
		lines: [{ sku: 'MOK-01', quantity: 500 }]
	});
	expect(result.data.lotId).toBeTruthy();

	const listResponse = await fetch(`${baseUrl}/import/shipments`);
	const list = await listResponse.json();
	expect(list.meta.count).toBe(1);
	expect(list.data[0].shipmentReference).toBe('HK-204');
});

it('rejects duplicate shipment references', async () => {
	const payload = {
		supplier: 'Supplier HK Ltd',
		shipmentReference: 'HK-205',
		lines: [{ sku: 'MOK-01', quantity: 1 }]
	};
	const request = () =>
		fetch(`${baseUrl}/import/shipments`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify(payload)
		});

	expect((await request()).status).toBe(201);
	const duplicate = await request();
	expect(duplicate.status).toBe(409);
	expect(await duplicate.json()).toMatchObject({
		error: { code: 'DUPLICATE_SHIPMENT_REFERENCE' }
	});
});

it('rejects invalid party fields', async () => {
	const response = await fetch(`${baseUrl}/import/shipments`, {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({
			supplier: ' ',
			shipmentReference: 'HK-206',
			lines: [{ sku: 'MOK-01', quantity: 0 }]
		})
	});

	expect(response.status).toBe(400);
	expect(await response.json()).toMatchObject({
		error: { code: 'VALIDATION_ERROR' }
	});
});
