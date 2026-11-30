import { execFileSync } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { createPrismaClient } from '../src/lib/prisma.js';

let directory: string;
let client: ReturnType<typeof createPrismaClient>;
let databaseUrl: string;

function deployMigrations() {
  execFileSync(process.execPath, ['scripts/prepare-database.js'], {
    env: { ...process.env, DATABASE_URL: databaseUrl },
    stdio: 'pipe',
    timeout: 10000,
  });
  execFileSync(process.execPath, [resolve('node_modules/prisma/build/index.js'), 'migrate', 'deploy'], {
    env: { ...process.env, DATABASE_URL: databaseUrl },
    stdio: 'pipe',
    timeout: 60000,
  });
}

beforeAll(async () => {
  directory = await mkdtemp(join(tmpdir(), 'dhl-service-test-'));
  databaseUrl = `file:${join(directory, 'shipments.sqlite').replaceAll('\\', '/')}`;
  deployMigrations();
  client = createPrismaClient(databaseUrl);
}, 60000);

afterAll(async () => {
  await client?.$disconnect();
  if (directory) await rm(directory, { recursive: true, force: true });
});

it('persists a shipment across reconnects and repeated migration deployment', async () => {
  const shipment = await client.shipment.create({
    data: {
      orderReference: 'TEST-ORDER-1001',
      recipientName: 'Test Recipient',
      addressLine: 'Teststraat 1',
      postalCode: '1000AA',
      city: 'Teststad',
      countryCode: 'NL',
    },
  });
  expect(shipment.phase).toBe('PENDING_PICKUP');
  expect(shipment.estimatedDeliveryAt).toBeNull();
  await client.$disconnect();
  deployMigrations();
  client = createPrismaClient(databaseUrl);
  const restored = await client.shipment.findUniqueOrThrow({ where: { id: shipment.id } });
  expect(restored).toEqual(shipment);
  expect(await client.shipment.count()).toBe(1);
}, 60000);
