import assert from 'node:assert/strict';
import { once } from 'node:events';
import test from 'node:test';
import express from 'express';
import { createDhlProxy } from '../dist/routes/dhl.js';

test('DHL proxy preserves the status body and only forwards transport routes', async (t) => {
  async function listen(app) {
    const server = app.listen(0, '127.0.0.1');
    t.after(() => server.close());
    await once(server, 'listening');
    return 'http://127.0.0.1:' + server.address().port;
  }
  const upstream = await listen(
    express()
      .use(express.json())
      .use((req, res) => res.json({ url: req.url, body: req.body })),
  );
  const url = await listen(express().use(express.json()).use(createDhlProxy(upstream)));
  const body = { changedBy: 'Sam', version: 1, status: 'SENT' };
  const path = '/dhl/shipments/2/status';
  const response = await fetch(url + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  assert.deepEqual(await response.json(), { url: path, body });
  assert.equal((await fetch(url + '/dhl/shipments')).status, 200);
  assert.equal((await fetch(url + '/dhl/shipments-other')).status, 404);
});
