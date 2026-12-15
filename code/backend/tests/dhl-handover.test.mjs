import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import { setTimeout as wait } from 'node:timers/promises';

async function localAddress() {
  const server = createServer().listen(0, '127.0.0.1');
  await once(server, 'listening');
  const { port } = server.address();
  server.close();
  return 'http://127.0.0.1:' + port;
}

async function request(url, body) {
  const response = await fetch(url, {
    method: body ? 'POST' : 'GET',
    headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(6000),
  });
  const result = await response.text();
  assert.ok(response.ok, url + ' ' + result);
  return JSON.parse(result).data;
}

test('DHL delivers each order line and import once across four services', async t => {
  const dir = mkdtempSync(join(tmpdir(), 'gifts4u-'));
  const services = ['warehouse', 'printz', 'hongkong', 'dhl'];
  const env = { ...process.env, HANDOVER_TOKEN: 'isolated-test' };
  const children = [];
  t.after(async () => {
    await Promise.all(children.map(async child => {
      if (child.exitCode !== null) return;
      const stopped = once(child, 'exit');
      child.kill();
      await stopped;
    }));
    rmSync(dir, { recursive: true, force: true, maxRetries: 3 });
  });
  for (const name of services) env[name.toUpperCase() + '_SERVICE_URL'] = await localAddress();
  const { WAREHOUSE_SERVICE_URL: warehouse, PRINTZ_SERVICE_URL: printz,
    HONGKONG_SERVICE_URL: hongkong, DHL_SERVICE_URL: dhl } = env;

  for (const name of services) {
    const cwd = join(import.meta.dirname, '..', name + '-service');
    const file = join(dir, name + '.sqlite');
    const db = new DatabaseSync(file);
    const migrations = join(cwd, 'prisma', 'migrations');
    for (const folder of readdirSync(migrations).sort().filter(f => /^\d/.test(f))) {
      db.exec(readFileSync(join(migrations, folder, 'migration.sql'), 'utf8'));
    }
    if (name === 'warehouse') {
      db.exec("INSERT INTO blank_products (id,sku,name,price,stockQuantity,updated_at) VALUES ('1','MOK','Mok',10,10,CURRENT_TIMESTAMP)");
    }
    db.close();
    const url = env[name.toUpperCase() + '_SERVICE_URL'];
    const child = spawn(process.execPath, ['dist/server.js'], {
      cwd, stdio: 'inherit',
      env: { ...env, PORT: new URL(url).port, DATABASE_URL: 'file:' + file.replaceAll('\\', '/') },
    });
    children.push(child);
    for (let attempt = 0; attempt < 100; attempt++) {
      if (await fetch(url + '/health').then(r => r.ok).catch(() => false)) break;
      assert.equal(child.exitCode, null);
      await wait(100);
    }
    assert.ok((await fetch(url + '/health')).ok);
  }

  // Check before GET /dhl/shipments can reconcile a missed push.
  function pushed(leg) {
    const db = new DatabaseSync(join(dir, 'dhl.sqlite'), { readOnly: true });
    const row = db.prepare('SELECT COUNT(*) AS n FROM Transport WHERE leg = ?').get(leg);
    db.close();
    assert.equal(row.n, 1);
  }
  for (const url of [warehouse + '/internal/receipts', printz + '/internal/receipts', dhl + '/internal/transports']) {
    assert.equal((await fetch(url, { method: 'POST' })).status, 403);
  }
  const stock = async () => (await request(warehouse + '/magazijn/stock/MOK')).stockQuantity;
  const jobs = () => request(printz + '/printz');
  const shipments = () => request(dhl + '/dhl/shipments');
  const change = (row, status) => request(dhl + '/dhl/shipments/' + row.id + '/status',
    { status, changedBy: 'Sam', version: row.version++ });
  const line = { orderId: 'WEB-1', itemId: 'WEB-1-1', sku: 'MOK', quantity: 2 };
  await request(printz + '/printz', { ...line, designUrl: 'https://example.org/private.png' });
  await request(warehouse + '/magazijn/dispatch', line);
  await request(warehouse + '/magazijn/dispatch', line);
  assert.equal(await stock(), 8);
  pushed('PRINTZ');
  const rows = await shipments();
  assert.equal(rows.length, 1);
  assert.equal(rows[0].leg, 'PRINTZ');
  assert.ok(!JSON.stringify(rows).includes('private.png'));
  await change(rows[0], 'FAILED');
  await change(rows[0], 'SENT');
  assert.deepEqual(await jobs(), []);
  await change(rows[0], 'DELIVERED');
  const ready = await jobs();
  assert.equal(ready.length, 1);
  assert.equal(ready[0].itemId, line.itemId);
  assert.equal((await shipments()).length, 1);
  for (const status of ['PRINTING', 'QUALITY_CHECK', 'READY_TO_SHIP']) {
    await request(printz + '/printz/' + ready[0].id + '/status', { status });
  }
  pushed('CUSTOMER');
  assert.deepEqual((await shipments()).map(r => r.leg), ['CUSTOMER', 'PRINTZ']);
  await request(hongkong + '/import/shipments', {
    supplier: 'HK', shipmentReference: 'HK-1', lines: [{ sku: 'MOK', quantity: 5 }],
  });
  pushed('IMPORT');
  const lot = (await shipments()).find(r => r.leg === 'IMPORT');
  assert.equal(await stock(), 8);
  await change(lot, 'DELIVERED');
  await change(lot, 'SENT');
  await change(lot, 'DELIVERED');
  assert.equal(await stock(), 13);
});
