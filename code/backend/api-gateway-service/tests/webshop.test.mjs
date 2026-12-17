import assert from 'node:assert/strict';
import { once } from 'node:events';
import test from 'node:test';
import express from 'express';
import { createWebshopProxy } from '../dist/routes/webshop.js';

test('webshop proxy forwards /webshop and returns 502 when upstream is down', async (t) => {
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

  const app = express();
  app.use(express.json());
  app.use(createWebshopProxy(upstream));
  const url = await listen(app);

  const body = { orderNumber: 'WEB-1' };
  const response = await fetch(url + '/webshop/orders', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { url: '/webshop/orders', body });

  const list = await fetch(url + '/webshop/orders');
  assert.equal(list.status, 200);
  assert.deepEqual(await list.json(), { url: '/webshop/orders', body: {} });

  const downApp = express();
  downApp.use(express.json());
  downApp.use(createWebshopProxy('http://127.0.0.1:1'));
  const downUrl = await listen(downApp);
  const down = await fetch(downUrl + '/webshop/orders');
  assert.equal(down.status, 502);
  assert.deepEqual(await down.json(), { error: 'webshop-service is unavailable' });
});
