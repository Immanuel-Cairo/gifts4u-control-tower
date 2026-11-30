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

beforeAll(async () => {
  const store = createMemoryIntakeStore();
  await createIntakeService(store).receive(orderReceived());
  await new Promise<void>((resolve) => {
    server = createApp({
      intakeService: createIntakeService(store),
      orderQueries: createOrderQueries(createMemoryViewStore(store.views)),
      serviceKey,
    }).listen(0, '127.0.0.1', resolve);
  });
  baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});

afterAll(async () => {
  await new Promise<void>((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
});

function post(body: unknown, key = serviceKey) {
  return fetch(`${baseUrl}/control-tower/events`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-service-key': key },
    body: JSON.stringify(body),
  });
}

it('returns 201 for a new event and 200 for its exact retry', async () => {
  const fresh = orderReceived({
    eventId: 'bbbbbbbb-cccc-4ddd-8eee-ffffffffffff',
    orderId: 'cccccccc-dddd-4eee-8fff-aaaaaaaaaaaa',
  });
  expect((await post(fresh)).status).toBe(201);
  const retry = await post(fresh);
  expect(retry.status).toBe(200);
  expect(await retry.json()).toMatchObject({ duplicate: true });
});

it('rejects requests without a valid service key', async () => {
  const response = await post(orderReceived(), 'wrong-key');
  expect(response.status).toBe(401);
});

it('rejects invalid payloads with a validation error', async () => {
  const response = await post({ ...orderReceived(), source: 'dhl' });
  expect(response.status).toBe(422);
  expect(await response.json()).toMatchObject({ error: { code: 'VALIDATION' } });
});
