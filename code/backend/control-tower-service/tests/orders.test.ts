import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { createIntakeService } from '../src/services/orderIntake.js';
import { createOrderQueries } from '../src/services/orderQueries.js';
import { orderReceived, serviceKey } from './helpers/event.js';
import { createMemoryIntakeStore } from './helpers/memoryStore.js';
import { createMemoryViewStore } from './helpers/memoryViewStore.js';

let server: Server;
let baseUrl: string;
const store = createMemoryIntakeStore();
const orderQueries = createOrderQueries(createMemoryViewStore(store.views));

beforeAll(async () => {
  await createIntakeService(store).receive(orderReceived());
  await new Promise<void>((resolve) => {
    server = createApp({ intakeService: createIntakeService(store), orderQueries, serviceKey }).listen(0, '127.0.0.1', resolve);
  });
  baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});

afterAll(async () => {
  await new Promise<void>((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
});

it('lists projected orders without restricted delivery data', async () => {
  const response = await fetch(`${baseUrl}/control-tower/orders`);
  expect(response.status).toBe(200);
  const body = await response.json();
  expect(body.meta).toEqual({ count: 1 });
  expect(body.data[0]).toMatchObject({
    orderId: 'f248ad63-a179-4075-9265-a0186b789a19',
    status: 'Order Received',
    source: 'webshop',
    eta: null,
  });
  expect(body.data[0].data).not.toHaveProperty('deliveryAddress');
});

it('returns a single order and a clear 404 for an unknown order', async () => {
  const found = await fetch(`${baseUrl}/control-tower/orders/f248ad63-a179-4075-9265-a0186b789a19`);
  expect(found.status).toBe(200);
  const missing = await fetch(`${baseUrl}/control-tower/orders/00000000-0000-4000-8000-000000000000`);
  expect(missing.status).toBe(404);
  expect(await missing.json()).toMatchObject({ error: { code: 'NOT_FOUND' } });
});
