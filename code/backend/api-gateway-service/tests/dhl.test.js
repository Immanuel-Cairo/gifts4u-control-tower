import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import { createDhlProxy } from '../dist/routes/dhl.js';

const servers = [];
async function listen(app) {
  let server;
  await new Promise((resolve) => { server = app.listen(0, '127.0.0.1', resolve); });
  servers.push(server);
  return `http://127.0.0.1:${server.address().port}`;
}
let url;
before(async () => {
  const upstream = express();
  upstream.use(express.json());
  upstream.put('/dhl/capacity', (req, res) => {
    res.json({ date: req.query.date, ...req.body });
  });
  upstream.get('/dhl/shipments', (req, res) => {
    res.status(403).json({ path: req.path, orderId: req.query.orderId, authorization: req.headers.authorization });
  });
  const gateway = express();
  gateway.use(express.json());
  gateway.use(createDhlProxy(await listen(upstream)));
  gateway.use((_req, res) => res.status(404).end());
  url = await listen(gateway);
});
after(async () => {
  for (const server of servers) await new Promise((resolve) => server.close(resolve));
});
test('preserves the DHL path, exact query, bearer token and upstream status', async () => {
  const response = await fetch(`${url}/dhl/shipments?orderId=ORDER%20%2F%202%3F%26`, {
    headers: { Authorization: 'Bearer test-session' },
  });
  assert.equal(response.status, 403);
  assert.deepEqual(await response.json(), {
    path: '/dhl/shipments', orderId: 'ORDER / 2?&', authorization: 'Bearer test-session',
  });
});
test('does not proxy a similarly prefixed route', async () => {
  assert.equal((await fetch(`${url}/dhl-other/shipments`)).status, 404);
});
test('forwards a parsed capacity request body through the gateway', async () => {
  const response = await fetch(`${url}/dhl/capacity?date=2026-12-24`, {
    method: 'PUT', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ planned: 120, available: 100, version: 0 }),
  });
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { date: '2026-12-24', planned: 120, available: 100, version: 0 });
});
test('returns a useful 502 when the DHL service is unavailable', async () => {
  const app = express();
  app.use(createDhlProxy('http://127.0.0.1:1'));
  const response = await fetch(`${await listen(app)}/dhl/shipments?orderId=1001`);
  assert.equal(response.status, 502);
  assert.equal(response.headers.get('cache-control'), 'no-store');
  assert.equal((await response.json()).error.code, 'UNAVAILABLE');
});
