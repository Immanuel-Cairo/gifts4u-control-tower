import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import jwt from 'jsonwebtoken';
import { createControlTower } from '../dist/app.js';
import { listen, close } from './http.mjs';

test('webshop order intake retains facts, deduplicates and requires separate write/read identities', async (t) => {
  const serviceKey = 'webshop-test-key-at-least-24-characters';
  const jwtSecret = 'test-only-admin-secret';
  const ct = createControlTower({ serviceKey, jwtSecret });
  const url = await listen(ct.server);
  t.after(async () => {
    await close(ct.server);
    ct.db.close();
  });
  const event = {
    eventId: randomUUID(),
    orderId: randomUUID(),
    source: 'webshop',
    type: 'order.received',
    occurredAt: '2026-12-09T12:00:00Z',
    data: {
      customerType: 'B2C',
      lines: [{ sku: 'MUG', quantity: 2 }],
      designVersion: 'v1',
      promisedDeliveryDate: '2026-12-24',
    },
  };
  const send = (body, key = serviceKey) =>
    fetch(url + '/control-tower/events', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-service-key': key },
      body: JSON.stringify(body),
    });
  assert.equal((await send(event, 'wrong')).status, 401);
  assert.equal((await send(event)).status, 201);
  assert.equal((await send(event)).status, 200);
  assert.equal(
    (await send({ ...event, data: { ...event.data, designVersion: 'v2' } }))
      .status,
    409,
  );
  assert.equal((await send({ ...event, eventId: randomUUID() })).status, 409);
  assert.equal((await fetch(url + '/control-tower/orders')).status, 401);
  assert.equal(
    (
      await fetch(url + '/control-tower/orders', {
        headers: { authorization: `Bearer ${serviceKey}` },
      })
    ).status,
    401,
  );
  const token = jwt.sign({ sub: '42', role: 'ADMIN' }, jwtSecret, {
    expiresIn: '1h',
  });
  const response = await fetch(url + '/control-tower/orders', {
    headers: { authorization: `Bearer ${token}` },
  });
  assert.equal(response.status, 200);
  const { orders } = await response.json();
  assert.equal(orders.length, 1);
  assert.equal(orders[0].status, 'Order Received');
  assert.deepEqual(orders[0].data, event.data);
  assert.equal((await fetch(url + '/')).status, 404);
});

test('invalid order data cannot write a partial projection', async (t) => {
  const ct = createControlTower();
  t.after(() => ct.db.close());
  const event = {
    eventId: randomUUID(),
    orderId: randomUUID(),
    source: 'webshop',
    type: 'order.received',
    occurredAt: '2026-12-09T12:00:00Z',
    data: {
      customerType: 'B2C',
      lines: [{ sku: 'MUG', quantity: 0 }],
      designVersion: 'v1',
      promisedDeliveryDate: '2026-12-24',
    },
  };
  assert.throws(() => ct.receive(event), { status: 422 });
  assert.deepEqual(ct.orders(), []);
  assert.equal(
    ct.db.prepare('SELECT COUNT(*) AS n FROM received_events').get().n,
    0,
  );
});
