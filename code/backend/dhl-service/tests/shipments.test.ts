import { execFileSync } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import jwt from 'jsonwebtoken';
import { afterAll, beforeAll, expect, it, vi } from 'vitest';
import { createPrismaClient } from '../src/lib/prisma.js';
import { createApp } from '../src/app.js';

const secret = 'dhl-test-secret-only';
const token = jwt.sign({ sub: 1, role: 'DHL' }, secret, { expiresIn: '1h' });
let directory: string;
let prisma: ReturnType<typeof createPrismaClient>;
let server: Server;
let baseUrl: string;
let shipmentId: string;

beforeAll(async () => {
  directory = await mkdtemp(join(tmpdir(), 'dhl-read-test-'));
  const databaseUrl = `file:${join(directory, 'shipments.sqlite').replaceAll('\\', '/')}`;
  execFileSync(process.execPath, ['scripts/prepare-database.js'], {
    env: { ...process.env, DATABASE_URL: databaseUrl }, stdio: 'pipe', timeout: 10000,
  });
  execFileSync(process.execPath, [resolve('node_modules/prisma/build/index.js'), 'migrate', 'deploy'], {
    env: { ...process.env, DATABASE_URL: databaseUrl }, stdio: 'pipe', timeout: 60000,
  });
  prisma = createPrismaClient(databaseUrl);
  const destination = {
    recipientName: 'Test Recipient', addressLine: 'Teststraat 1A',
    postalCode: '1000AA', city: 'Teststad', countryCode: 'NL',
  };
  const shipment = await prisma.shipment.create({ data: {
    ...destination, orderReference: '1001', phase: 'IN_TRANSIT',
    estimatedDeliveryAt: new Date('2026-12-20T14:00:00Z'),
  } });
  shipmentId = shipment.id;
  await prisma.shipment.create({ data: { ...destination, orderReference: '1001' } });
  await prisma.shipment.create({ data: { ...destination, orderReference: '10010', phase: 'DELIVERED' } });
  await prisma.shipment.create({ data: { ...destination, orderReference: 'ORDER / 2?&', phase: 'DELIVERED' } });
  await new Promise<void>((done) => {
    server = createApp(prisma, secret).listen(0, '127.0.0.1', done);
  });
  baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
}, 60000);

afterAll(async () => {
  if (server) await new Promise<void>((done) => server.close(() => done()));
  await prisma?.$disconnect();
  if (directory) await rm(directory, { recursive: true, force: true });
});

function request(path: string, session: string | null = token) {
  return fetch(`${baseUrl}${path}`, { headers: session ? { Authorization: `Bearer ${session}` } : {} });
}

it('shows only the exact order shipments with destination, confirmed phase and estimated delivery', async () => {
  const response = await request('/dhl/shipments?orderId=1001');
  expect(response.status).toBe(200);
  expect(response.headers.get('cache-control')).toBe('no-store');
  const body = await response.json();
  expect(body.meta.count).toBe(2);
  expect(body.data).toHaveLength(2);
  expect(body.data.find((item: { shipmentId: string }) => item.shipmentId === shipmentId)).toEqual({
    shipmentId, orderId: '1001', status: 'In Transit', eta: '2026-12-20T14:00:00.000Z',
    destination: { recipientName: 'Test Recipient', addressLine: 'Teststraat 1A', postalCode: '1000AA', city: 'Teststad', countryCode: 'NL' },
  });
  expect(body.data.every((item: { orderId: string }) => item.orderId === '1001')).toBe(true);
});

it('returns the same shipment projection through the detail contract', async () => {
  const response = await request(`/dhl/shipments/${shipmentId}`);
  expect(response.status).toBe(200);
  const body = await response.json();
  expect(Object.keys(body).sort()).toEqual(['destination', 'eta', 'orderId', 'shipmentId', 'status']);
  expect(body.orderId).toBe('1001');
  expect(body.shipmentId).toBe(shipmentId);
});

it('keeps a missing ETA unknown and does not infer a pickup or readiness', async () => {
  const body = await (await request('/dhl/shipments?orderId=1001')).json();
  expect(body.data.find((item: { eta: string | null }) => item.eta === null)?.status).toBe('Planned');
  expect(await prisma.shipment.count()).toBe(4);
});

it('preserves opaque order references with reserved URL characters', async () => {
  const body = await (await request(`/dhl/shipments?orderId=${encodeURIComponent('ORDER / 2?&')}`)).json();
  expect(body.meta.count).toBe(1);
  expect(body.data[0].orderId).toBe('ORDER / 2?&');
  expect(body.data[0].status).toBe('Delivered');
});

it('returns an empty result for an unknown order', async () => {
  const response = await request('/dhl/shipments?orderId=unknown');
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ data: [], meta: { count: 0 } });
});

it.each(['', '?orderId=', '?orderId=%20', '?orderId=1&orderId=2', '?orderId[]=1', `?orderId=${'a'.repeat(201)}`])('rejects invalid order filters %s', async (query) => {
  expect((await request(`/dhl/shipments${query}`)).status).toBe(400);
});

it('distinguishes malformed shipment IDs from unknown shipments', async () => {
  expect((await request('/dhl/shipments/not-a-uuid')).status).toBe(400);
  expect((await request('/dhl/shipments/00000000-0000-4000-8000-000000000000')).status).toBe(404);
});

it.each([
  null, 'invalid',
  jwt.sign({ sub: 1, role: 'DHL' }, 'wrong-secret', { expiresIn: '1h' }),
  jwt.sign({ sub: 1, role: 'DHL' }, secret, { expiresIn: -1 }),
  jwt.sign({ sub: 1, role: 'DHL' }, secret),
])('rejects a missing, invalid or expired session', async (session) => {
  const response = await request('/dhl/shipments?orderId=1001', session);
  expect(response.status).toBe(401);
  expect(await response.text()).not.toContain('Teststraat');
});

it.each(['USER', 'PRINTZ', 'ADMIN'])('rejects a %s role before exposing shipment information', async (role) => {
  const session = jwt.sign({ sub: 1, role }, secret, { expiresIn: '1h' });
  expect((await request(`/dhl/shipments/${shipmentId}`, session)).status).toBe(403);
});

it('reports database failure without leaking connection or shipment details', async () => {
  const spy = vi.spyOn(prisma.shipment, 'findMany').mockRejectedValueOnce(new Error('private database path'));
  try {
    const response = await request('/dhl/shipments?orderId=1001');
    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({ error: { code: 'UNAVAILABLE', message: 'Shipments could not be loaded' } });
  } finally { spy.mockRestore(); }
});
