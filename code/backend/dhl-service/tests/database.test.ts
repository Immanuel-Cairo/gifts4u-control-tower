import { execFileSync } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterAll, beforeAll, expect, it, vi } from 'vitest';
import { createPrismaClient } from '../src/lib/prisma.js';

import { TransportService } from '../src/services/TransportService.js';
import { createApp } from '../src/app.js';
import { once } from 'node:events';

let directory: string;
let client: ReturnType<typeof createPrismaClient>;
let databaseUrl: string;

function deployMigrations() {
  execFileSync(process.execPath, ['scripts/prepare-database.js'], {
    env: { ...process.env, DATABASE_URL: databaseUrl },
    stdio: 'pipe',
    timeout: 10000,
  });
  execFileSync(
    process.execPath,
    [resolve('node_modules/prisma/build/index.js'), 'migrate', 'deploy'],
    {
      env: { ...process.env, DATABASE_URL: databaseUrl },
      stdio: 'pipe',
      timeout: 60000,
    },
  );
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

it('keeps equal SKUs separate and releases the customer leg only once', async () => {
  const service = new TransportService(client);
  const job = { orderId: 'WEB-1', itemId: 'WEB-1-1', sku: 'MOK', status: 'RECEIVED' };
  await service.register(job, 'PRINTZ');
  await service.register({ ...job, itemId: 'WEB-1-2' }, 'PRINTZ');
  expect(await client.transport.count()).toBe(2);
  const ready = { ...job, status: 'READY_TO_SHIP' };
  await service.syncPrints([ready, ready, job]);
  expect(await client.transport.count()).toBe(3);
  const row = await client.transport.findFirstOrThrow({ where: { leg: 'CUSTOMER' } });
  expect(row.itemId).toBe(job.itemId);
  expect(await service.change(row.id, 0, 'RECEIVED', 'Sam')).toBe(200);
  expect(await service.change(row.id, 0, 'RECEIVED', 'Sam')).toBe(409);
  expect(await service.change(row.id, 1, 'FAILED', 'Kim')).toBe(200);
  expect(await client.transport.findUnique({ where: { id: row.id } })).toMatchObject({
    status: 'RECEIVED',
    failed: true,
  });
  expect(await service.change(row.id, 2, 'SENT', 'Kim')).toBe(200);
  expect(await service.change(row.id, 3, 'DELIVERED', 'Kim')).toBe(200);
  expect(await service.change(row.id, 4, 'DELIVERED', 'Sam')).toBe(409);
  const changes = await client.transportChange.findMany({
    where: { transportId: row.id },
    orderBy: { id: 'asc' },
  });
  expect(changes.map((change) => change.changedBy)).toEqual(['Sam', 'Kim', 'Kim', 'Kim']);
});

it('allows direct status selection and corrections without losing the audit trail', async () => {
  const service = new TransportService(client);
  const { id } = await client.transport.create({
    data: { orderId: 'WEB-EDIT', itemId: 'WEB-EDIT-1', sku: 'MOK', leg: 'CUSTOMER' },
  });
  const statuses = ['DELIVERED', 'SENT', 'FAILED', 'SENT', 'PLANNED'];
  for (const [version, status] of statuses.entries()) {
    expect(await service.change(id, version, status, 'Noor')).toBe(200);
  }
  expect(await service.change(id, 1, 'RECEIVED', 'Sam')).toBe(409);
  const row = await client.transport.findUniqueOrThrow({
    where: { id },
    include: { history: { orderBy: { id: 'asc' } } },
  });
  expect(row).toMatchObject({ status: 'PLANNED', failed: false, version: 5 });
  expect(row.history.map((change) => change.status)).toEqual(statuses);
});

it('rejects empty names and keeps import separate from webshop lines', async () => {
  const service = new TransportService(client);
  await service.syncImports([{ shipmentReference: 'HK-1', lines: [{ id: '1', sku: 'MOK' }] }]);
  const row = await client.transport.findFirstOrThrow({ where: { leg: 'IMPORT' } });
  const server = createApp(client).listen(0, '127.0.0.1');
  try {
    await once(server, 'listening');
    const address = server.address();
    if (!address || typeof address === 'string') throw new Error('No port');
    const url = 'http://127.0.0.1:' + address.port + '/dhl/shipments/' + row.id + '/status';
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ changedBy: '  ', status: 'RECEIVED', version: 0 }),
    });
    expect(response.status).toBe(400);
    expect(await client.transportChange.count({ where: { transportId: row.id } })).toBe(0);
  } finally {
    server.close();
  }
});

it('keeps customer tracking and history visible when Printz goes offline', async () => {
  const service = new TransportService(client);
  const job = {
    orderId: 'WEB-CT',
    itemId: 'CT-1',
    sku: '02 M W',
    status: 'READY_TO_SHIP',
  };
  const source = vi.fn(async (url: string) =>
    Response.json({ data: url.includes('/printz?') ? [job] : [] }),
  );
  vi.stubGlobal('fetch', source);
  try {
    const first = await service.overview();
    const row = first.data.find((item) => item.orderId === job.orderId && item.leg === 'CUSTOMER')!;
    await service.change(row.id, row.version, 'RECEIVED', 'Noor');
    source.mockRejectedValueOnce(new Error('Printz unavailable'));
    const snapshot = await service.overview();
    expect(snapshot.meta.unavailable).toEqual(['Printz']);
    expect(snapshot.data.find((item) => item.id === row.id)).toMatchObject({
      trackingNumber: row.trackingNumber,
      status: 'RECEIVED',
      history: [{ changedBy: 'Noor', status: 'RECEIVED' }],
    });
  } finally {
    vi.unstubAllGlobals();
  }
});

it('retries an unacknowledged delivery without duplicating its status or sending designs', async () => {
  const service = new TransportService(client);
  const line = { orderId: 'WEB-RETRY', itemId: 'WEB-RETRY-1', sku: 'MOK', quantity: 3 };
  const { id } = await service.register(line, 'PRINTZ');
  const notify = vi.fn().mockRejectedValueOnce(new Error('Offline')).mockResolvedValue(new Response());
  vi.stubGlobal('fetch', notify);
  try {
    expect(await service.change(id, 0, 'FAILED', 'Kim')).toBe(200);
    expect(notify).not.toHaveBeenCalled();
    expect(await service.change(id, 1, 'DELIVERED', 'Kim')).toBe(200);
    expect(await service.change(id, 1, 'DELIVERED', 'Kim')).toBe(409);
    await service.retryReceipts();
    await service.retryReceipts();
    expect(notify).toHaveBeenCalledTimes(2);
    expect(JSON.parse(notify.mock.calls[1][1].body)).toEqual(line);
    expect(await client.transportChange.count({ where: { transportId: id } })).toBe(2);
  } finally {
    vi.unstubAllGlobals();
  }
});
