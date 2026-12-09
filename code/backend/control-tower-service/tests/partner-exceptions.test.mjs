import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import jwt from 'jsonwebtoken';
import { createControlTower } from '../dist/app.js';
import { listen, close } from '../tests/http.mjs';

const serviceKey = 'webshop-service-test-only-key',
  dhlKey = 'dhl-service-test-only-key-123',
  printzKey = 'printz-service-test-only-key',
  secret = 'admin-session-test-secret';
const admin = () =>
  jwt.sign({ sub: '42', role: 'ADMIN' }, secret, { expiresIn: '1h' });
function event(source = 'printz', orders = ['1001']) {
  const id = randomUUID();
  return {
    eventId: id,
    source,
    type: 'exception.raised',
    aggregateType: 'exception',
    aggregateId: id,
    occurredAt: '2026-12-06T14:00:00Z',
    data: {
      exceptionId: id,
      cause:
        source === 'printz'
          ? 'Printmachine storing'
          : 'Capaciteitstekort op 2026-12-24: 120 geplande zendingen, 100 plekken, tekort 20.',
      owner: 'Transportplanner',
      nextAction: 'Extra capaciteit regelen',
      urgency: 'high',
      affectedOrderIds: orders,
      state: 'open',
    },
  };
}
function seed(ct) {
  const view = {
    orderId: '1001',
    status: 'Printing',
    source: 'printz',
    occurredAt: '2026-12-05T13:00:00Z',
    receivedAt: '2026-12-05T13:01:00Z',
    data: {
      customerType: 'B2C',
      lines: [],
      promisedDeliveryDate: '2026-12-24',
    },
    eta: null,
    exceptions: [],
  };
  ct.db
    .prepare('INSERT INTO order_views VALUES (?,?)')
    .run('1001', JSON.stringify(view));
  return view;
}
async function setup(t, options = {}) {
  const ct = createControlTower({
    serviceKey,
    partnerKeys: { dhl: dhlKey, printz: printzKey },
    jwtSecret: secret,
    ...options,
  });
  const url = await listen(ct.server);
  t.after(async () => {
    await close(ct.server);
    ct.db.close();
  });
  return {
    ct,
    url,
    send: (body, key = body?.source === 'dhl' ? dhlKey : printzKey) =>
      fetch(url + '/control-tower/partner-events', {
        method: 'POST',
        headers: {
          authorization: `Bearer ${key}`,
          'content-type': 'application/json',
        },
        body: JSON.stringify(body),
      }),
    list: (token = admin()) =>
      fetch(url + '/control-tower/exceptions?state=open', {
        headers: { authorization: `Bearer ${token}` },
      }),
  };
}

test('R32-US-01: an exception for order 1001 leaves its Printing status and every confirmed field intact', async (t) => {
  const { ct, send, list, url } = await setup(t);
  const original = seed(ct),
    e = event();
  const response = await send(e);
  assert.equal(response.status, 201);
  assert.deepEqual(await response.json(), { id: e.eventId, duplicate: false });
  const orders = await (
    await fetch(url + '/control-tower/orders', {
      headers: { authorization: `Bearer ${admin()}` },
    })
  ).json();
  assert.deepEqual(orders.orders, [original]);
  const responseList = await list();
  assert.equal(responseList.headers.get('cache-control'), 'no-store');
  const { data } = await responseList.json();
  assert.equal(data.length, 1);
  assert.equal(data[0].cause, 'Printmachine storing');
  assert.deepEqual(data[0].affectedOrderIds, ['1001']);
  assert.equal(data[0].state, 'open');
});

test('DHL capacity exceptions without affected orders retain date/count in the cause without inventing orders', async (t) => {
  const { ct, send, list } = await setup(t);
  const e = event('dhl', []);
  assert.equal((await send(e)).status, 201);
  const { data } = await (await list()).json();
  assert.match(data[0].cause, /2026-12-24.*tekort 20/);
  assert.deepEqual(data[0].affectedOrderIds, []);
  assert.equal(
    ct.db.prepare('SELECT COUNT(*) AS n FROM order_views').get().n,
    0,
  );
});

test('retries including concurrent submissions produce one event and one projection; conflicting retries do not overwrite', async (t) => {
  const { ct, send } = await setup(t);
  seed(ct);
  const e = event();
  const results = await Promise.all([send(e), send(e)]);
  assert.deepEqual(results.map((r) => r.status).sort(), [200, 201]);
  const reordered = { ...e, data: { ...e.data } };
  assert.equal((await send(reordered)).status, 200);
  assert.equal(
    (await send({ ...e, data: { ...e.data, cause: 'Other' } })).status,
    409,
  );
  assert.equal((await send({ ...e, eventId: randomUUID() })).status, 409);
  assert.equal(
    ct.db.prepare('SELECT COUNT(*) AS n FROM partner_events').get().n,
    1,
  );
  assert.equal(
    ct.db.prepare('SELECT COUNT(*) AS n FROM exception_views').get().n,
    1,
  );
});

test('persisted events survive a process reopen and retry with the same acknowledgement', async () => {
  const directory = mkdtempSync(join(tmpdir(), 'ct149-')),
    database = join(directory, 'ct.sqlite');
  let ct, url;
  const e = event('dhl', []),
    options = {
      database,
      serviceKey,
      partnerKeys: { dhl: dhlKey },
      jwtSecret: secret,
    };
  const send = () =>
    fetch(url + '/control-tower/partner-events', {
      method: 'POST',
      headers: {
        authorization: `Bearer ${dhlKey}`,
        'content-type': 'application/json',
      },
      body: JSON.stringify(e),
    });
  try {
    ct = createControlTower(options);
    url = await listen(ct.server);
    assert.equal((await send()).status, 201);
    await close(ct.server);
    ct.db.close();
    ct = null;
    ct = createControlTower(options);
    url = await listen(ct.server);
    const response = await send();
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { id: e.eventId, duplicate: true });
    assert.equal(
      ct.db.prepare('SELECT COUNT(*) AS n FROM exception_views').get().n,
      1,
    );
  } finally {
    if (ct) {
      await close(ct.server);
      ct.db.close();
    }
    rmSync(directory, { recursive: true, force: true });
  }
});

test('a projection write failure rolls back the inbox and allows a later clean retry', async (t) => {
  const { ct, send } = await setup(t);
  seed(ct);
  const e = event();
  ct.db.exec(
    "CREATE TRIGGER reject_projection BEFORE INSERT ON exception_views BEGIN SELECT RAISE(ABORT,'test failure'); END;",
  );
  assert.equal((await send(e)).status, 503);
  assert.equal(
    ct.db.prepare('SELECT COUNT(*) AS n FROM partner_events').get().n,
    0,
  );
  ct.db.exec('DROP TRIGGER reject_projection');
  assert.equal((await send(e)).status, 201);
});

test('unknown linked orders reject the complete event without a partial projection', async (t) => {
  const { ct, send } = await setup(t);
  seed(ct);
  assert.equal((await send(event('printz', ['1001', 'missing']))).status, 404);
  assert.equal(
    ct.db.prepare('SELECT COUNT(*) AS n FROM partner_events').get().n,
    0,
  );
});

test('partner identity is required, cannot spoof another source, and cannot read the administrator API', async (t) => {
  const { send, list } = await setup(t);
  assert.equal((await send(event('dhl', []), 'bad')).status, 401);
  assert.equal((await send(event('printz', []), dhlKey)).status, 403);
  assert.equal((await list(dhlKey)).status, 401);
  assert.equal(
    (
      await list(
        jwt.sign({ sub: '2', role: 'DHL' }, secret, { expiresIn: '1h' }),
      )
    ).status,
    403,
  );
  assert.equal(
    (
      await list(
        jwt.sign({ sub: '2', role: 'ADMIN' }, secret, { expiresIn: -1 }),
      )
    ).status,
    401,
  );
  assert.equal(
    (await list(jwt.sign({ sub: '2', role: 'ADMIN' }, secret))).status,
    401,
  );
  assert.equal(
    (
      await list(
        jwt.sign({ sub: '2', role: 'ADMIN' }, secret, {
          expiresIn: '1h',
          algorithm: 'HS384',
        }),
      )
    ).status,
    401,
  );
});

test('missing configuration fails closed, and the existing webshop flow remains available', async (t) => {
  const { send, list, url } = await setup(t, {
    partnerKeys: {},
    jwtSecret: undefined,
  });
  assert.equal((await send(event('dhl', []))).status, 503);
  assert.equal((await list()).status, 503);
  assert.equal((await fetch(url + '/health')).status, 200);
});

test('invalid event fields and unsupported status changes are rejected without writes', async (t) => {
  const { ct, send } = await setup(t);
  const e = event('dhl', []);
  for (const candidate of [
    null,
    { ...e, extra: true },
    { ...e, type: 'shipment.delivered' },
    { ...e, occurredAt: '2026-02-30T12:00:00Z' },
    { ...e, data: { ...e.data, owner: ' ' } },
    { ...e, data: { ...e.data, urgency: 'urgent' } },
    { ...e, data: { ...e.data, state: 'closed' } },
    { ...e, data: { ...e.data, exceptionId: randomUUID() } },
    { ...e, data: { ...e.data, affectedOrderIds: ['1001', '1001'] } },
    { ...e, data: { ...e.data, cause: 'x'.repeat(2001) } },
  ])
    assert.equal((await send(candidate, dhlKey)).status, 422);
  assert.equal(
    ct.db.prepare('SELECT COUNT(*) AS n FROM partner_events').get().n,
    0,
  );
});

test('body limits, content type, malformed JSON, filters and session cookies are checked', async (t) => {
  const { url } = await setup(t);
  const headers = {
    authorization: `Bearer ${dhlKey}`,
    'content-type': 'application/json',
  };
  const post = (body) =>
    fetch(url + '/control-tower/partner-events', {
      method: 'POST',
      headers,
      body,
    });
  assert.equal((await post('{')).status, 400);
  assert.equal((await post('x'.repeat(70000))).status, 413);
  assert.equal(
    (
      await fetch(url + '/control-tower/partner-events', {
        method: 'POST',
        headers: { authorization: `Bearer ${dhlKey}` },
        body: '{}',
      })
    ).status,
    415,
  );
  assert.equal(
    (
      await fetch(url + '/control-tower/exceptions?state=closed', {
        headers: { authorization: `Bearer ${admin()}` },
      })
    ).status,
    400,
  );
  assert.equal(
    (
      await fetch(url + '/control-tower/exceptions', {
        headers: { cookie: `token=${admin()}` },
      })
    ).status,
    200,
  );
});
