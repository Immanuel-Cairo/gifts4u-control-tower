// Run against a built checkout of DHL PR #217; all data is temporary.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import jwt from 'jsonwebtoken';
import { createControlTower } from '../dist/app.js';
import { listen, close } from '../tests/http.mjs';

const root = resolve(process.argv[2] ?? '../dhl-service');
const { createApp } = await import(
  pathToFileURL(join(root, 'dist/app.js')).href
);
const { createPrismaClient } = await import(
  pathToFileURL(join(root, 'dist/lib/prisma.js')).href
);
const directory = mkdtempSync(join(tmpdir(), 'dhl-ct149-'));
const databaseUrl = `file:${join(directory, 'dhl.sqlite').replaceAll('\\', '/')}`;
const secret = 'integration-jwt-secret',
  partnerToken = 'dhl-ct-integration-test-only-key';
const options = {
  database: join(directory, 'ct.sqlite'),
  serviceKey: 'webshop-integration-test-only-key',
  partnerKeys: { dhl: partnerToken },
  jwtSecret: secret,
};
let ct, dhlServer, prisma;
try {
  execFileSync(process.execPath, [join(root, 'scripts/prepare-database.js')], {
    cwd: root,
    env: { ...process.env, DATABASE_URL: databaseUrl },
    stdio: 'pipe',
    timeout: 60000,
  });
  execFileSync(
    process.execPath,
    [join(root, 'node_modules/prisma/build/index.js'), 'migrate', 'deploy'],
    {
      cwd: root,
      env: { ...process.env, DATABASE_URL: databaseUrl },
      stdio: 'pipe',
      timeout: 60000,
    },
  );
  prisma = createPrismaClient(databaseUrl);
  ct = createControlTower(options);
  const ctUrl = await listen(ct.server),
    ctPort = Number(new URL(ctUrl).port);
  dhlServer = createApp(prisma, secret, {
    url: ctUrl + '/control-tower/partner-events',
    token: partnerToken,
  }).listen(0, '127.0.0.1');
  await new Promise((done) => dhlServer.once('listening', done));
  const dhlUrl = `http://127.0.0.1:${dhlServer.address().port}/dhl`;
  const dhlSession = jwt.sign({ sub: '42', role: 'DHL' }, secret, {
      expiresIn: '1h',
    }),
    adminSession = jwt.sign({ sub: '43', role: 'ADMIN' }, secret, {
      expiresIn: '1h',
    });
  const request = (path, body, method = 'POST') =>
    fetch(dhlUrl + path, {
      method,
      headers: {
        authorization: `Bearer ${dhlSession}`,
        'content-type': 'application/json',
      },
      body: JSON.stringify(body),
    });
  const list = () =>
    fetch(ctUrl + '/control-tower/exceptions', {
      headers: { authorization: `Bearer ${adminSession}` },
    }).then((r) => r.json());
  const input = (date) => ({
    eventId: randomUUID(),
    date,
    version: 1,
    owner: 'DHL-planner',
    nextAction: 'Extra voertuig regelen',
  });
  assert.equal(
    (
      await request(
        '/capacity?date=2026-12-24',
        { planned: 120, available: 100, version: 0 },
        'PUT',
      )
    ).status,
    201,
  );
  const first = input('2026-12-24'),
    registered = await request('/capacity/exceptions', first);
  assert.equal(registered.status, 201);
  assert.equal((await registered.json()).data.syncStatus, 'CONFIRMED');
  const received = (await list()).data;
  assert.equal(received.length, 1);
  assert.equal(received[0].exceptionId, first.eventId);
  assert.match(received[0].cause, /2026-12-24.*tekort 20/);
  assert.equal((await request('/capacity/exceptions', first)).status, 200);
  assert.equal((await list()).data.length, 1);
  await close(ct.server);
  ct.db.close();
  ct = null;
  assert.equal(
    (
      await request(
        '/capacity?date=2026-12-25',
        { planned: 120, available: 100, version: 0 },
        'PUT',
      )
    ).status,
    201,
  );
  const second = input('2026-12-25');
  assert.equal(
    (await (await request('/capacity/exceptions', second)).json()).data
      .syncStatus,
    'PENDING',
  );
  ct = createControlTower(options);
  await listen(ct.server, ctPort);
  assert.equal((await list()).data.length, 1);
  assert.equal(
    (
      await (
        await request(`/capacity/exceptions/${second.eventId}/retry`, {})
      ).json()
    ).data.syncStatus,
    'CONFIRMED',
  );
  assert.equal((await list()).data.length, 2);
  console.log(
    'PASS: real DHL HTTP → Control Tower → matching ACK; shortage 20, deduplication, receiver outage/restart and durable retry.',
  );
} finally {
  if (dhlServer) await close(dhlServer);
  if (ct) {
    await close(ct.server);
    ct.db.close();
  }
  await prisma?.$disconnect();
  rmSync(directory, { recursive: true, force: true });
}
