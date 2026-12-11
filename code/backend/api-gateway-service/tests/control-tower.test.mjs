import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import express from 'express';
import { createControlTowerProxy } from '../dist/routes/control-tower.js';

const listen = (server) =>
  new Promise((resolve) =>
    server.listen(0, '127.0.0.1', () =>
      resolve(`http://127.0.0.1:${server.address().port}`),
    ),
  );
const close = (server) =>
  new Promise((resolve) => {
    server.close(resolve);
    server.closeAllConnections();
  });

test('Control Tower proxy forwards exact paths, JWTs, partner credentials and parsed JSON', async (t) => {
  const upstream = createServer(async (req, res) => {
    let body = '';
    for await (const chunk of req) body += chunk;
    res.setHeader('content-type', 'application/json');
    res.end(
      JSON.stringify({
        path: req.url,
        authorization: req.headers.authorization,
        body: body ? JSON.parse(body) : null,
      }),
    );
  });
  const target = await listen(upstream);
  const app = express();
  app.use(express.json());
  app.use(createControlTowerProxy(target));
  const gateway = createServer(app),
    url = await listen(gateway);
  t.after(async () => {
    await close(gateway);
    await close(upstream);
  });
  for (const path of [
    '/control-tower/orders',
    '/control-tower/exceptions?state=open',
  ]) {
    const response = await fetch(url + path, {
      headers: { authorization: 'Bearer admin-test-token' },
    });
    assert.deepEqual(await response.json(), {
      path,
      authorization: 'Bearer admin-test-token',
      body: null,
    });
  }
  const event = { eventId: 'test-event', data: { cause: 'Printstoring' } };
  const response = await fetch(url + '/control-tower/partner-events', {
    method: 'POST',
    headers: {
      authorization: 'Bearer partner-test-token',
      'content-type': 'application/json',
    },
    body: JSON.stringify(event),
  });
  assert.deepEqual(await response.json(), {
    path: '/control-tower/partner-events',
    authorization: 'Bearer partner-test-token',
    body: event,
  });
  assert.equal((await fetch(url + '/control-tower-other/orders')).status, 404);
});

test('unavailable Control Tower returns an explicit non-cacheable 502', async (t) => {
  const unavailable = createServer();
  const target = await listen(unavailable);
  await close(unavailable);
  const app = express();
  app.use(createControlTowerProxy(target));
  const gateway = createServer(app),
    url = await listen(gateway);
  t.after(() => close(gateway));
  const response = await fetch(url + '/control-tower/orders');
  assert.equal(response.status, 502);
  assert.equal(response.headers.get('cache-control'), 'no-store');
  assert.equal((await response.json()).error.code, 'UPSTREAM_UNAVAILABLE');
});
