import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import jwt from 'jsonwebtoken';
import { afterAll, beforeAll, expect, it, vi } from 'vitest';
import { createPrismaClient } from '../src/lib/prisma.js';
import { createApp } from '../src/app.js';
import { CapacityExceptionService } from '../src/services/CapacityExceptionService.js';

const secret = 'exception-test-only';
const token = jwt.sign({ sub: 8, role: 'DHL' }, secret, { expiresIn: '1h' });
let directory: string;
let prisma: ReturnType<typeof createPrismaClient>;
let server: Server;
let tower: Server;
let baseUrl: string;
let towerUrl: string;
let receiverMode: 'offline' | 'wrong-ack' | 'ack' | 'timeout' = 'offline';
const received: { id: string; raw: string; authorization: string | undefined }[] = [];

beforeAll(async () => {
  directory = await mkdtemp(join(tmpdir(), 'dhl-exception-test-'));
  const databaseUrl = `file:${join(directory, 'exceptions.sqlite').replaceAll('\\', '/')}`;
  for (const args of [['scripts/prepare-database.js'], [resolve('node_modules/prisma/build/index.js'), 'migrate', 'deploy']]) {
    execFileSync(process.execPath, args, { env: { ...process.env, DATABASE_URL: databaseUrl }, stdio: 'pipe', timeout: 60000 });
  }
  prisma = createPrismaClient(databaseUrl);
  for (const date of ['2026-12-24', '2026-12-25', '2026-12-26', '2026-12-27']) {
    await prisma.capacityPlan.create({ data: { date, planned: 120, available: 100, updatedById: '8' } });
  }
  await prisma.capacityPlan.create({ data: { date: '2026-12-28', planned: 80, available: 100, updatedById: '8' } });
  tower = createServer((req, res) => {
    let raw = '';
    req.on('data', chunk => { raw += String(chunk); });
    req.on('end', () => {
      const event = JSON.parse(raw) as { eventId: string };
      received.push({ id: event.eventId, raw, authorization: req.headers.authorization });
      res.setHeader('content-type', 'application/json');
      if (receiverMode === 'timeout') { setTimeout(() => { res.writeHead(503).end('{}'); }, 3500); return; }
      if (receiverMode === 'offline') { res.writeHead(503).end('{}'); return; }
      res.end(JSON.stringify({ id: receiverMode === 'ack' ? event.eventId : 'wrong-id', duplicate: received.filter(x => x.id === event.eventId).length > 1 }));
    });
  });
  await new Promise<void>(done => tower.listen(0, '127.0.0.1', done));
  towerUrl = `http://127.0.0.1:${(tower.address() as AddressInfo).port}/control-tower/partner-events`;
  await new Promise<void>(done => { server = createApp(prisma, secret, { url: towerUrl, token: 'service-identity' }).listen(0, '127.0.0.1', done); });
  baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}/dhl/capacity/exceptions`;
}, 60000);
afterAll(async () => {
  for (const listener of [server, tower]) if (listener) await new Promise<void>(done => listener.close(() => done()));
  await prisma?.$disconnect();
  if (directory) await rm(directory, { recursive: true, force: true });
});

function input(date = '2026-12-24') {
  return { eventId: randomUUID(), date, version: 1, owner: 'DHL-planner', nextAction: 'Extra voertuig regelen' };
}
function request(path = '', body?: unknown, session = token) {
  return fetch(baseUrl + path, { method: body === undefined ? 'GET' : 'POST', headers: { Authorization: `Bearer ${session}`, 'Content-Type': 'application/json' }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
}

it('records the date and shortage of 20 even when Control Tower is offline; retries the same event after restart', async () => {
  const body = input();
  const response = await request('', body);
  expect(response.status).toBe(201);
  expect((await response.json()).data).toMatchObject({ exceptionId: body.eventId, date: '2026-12-24', shortage: 20, owner: body.owner, nextAction: body.nextAction, syncStatus: 'PENDING' });
  const stored = await prisma.capacityException.findUniqueOrThrow({ where: { id: body.eventId } });
  expect(stored.createdById).toBe('8');
  expect(stored.attempts).toBe(1);
  expect(JSON.parse(stored.payload)).toMatchObject({ source: 'dhl', type: 'exception.raised', data: { affectedOrderIds: [], state: 'open' } });
  expect(received[0].authorization).toBe('Bearer service-identity');
  await prisma.$disconnect();
  await prisma.$connect();
  receiverMode = 'wrong-ack';
  await new CapacityExceptionService(prisma, { url: towerUrl, token: 'service-identity' }).flushPending();
  expect((await prisma.capacityException.findUniqueOrThrow({ where: { id: body.eventId } })).deliveredAt).toBeNull();
  receiverMode = 'ack';
  const retry = await request(`/${body.eventId}/retry`, {});
  expect((await retry.json()).data.syncStatus).toBe('CONFIRMED');
  const messages = received.filter(item => item.id === body.eventId);
  expect(messages).toHaveLength(3);
  expect(new Set(messages.map(item => item.raw)).size).toBe(1);
  await request(`/${body.eventId}/retry`, {});
  expect(received.filter(item => item.id === body.eventId)).toHaveLength(3);
});

it('deduplicates retries and concurrent submissions for the same planning version', async () => {
  const body = input('2026-12-25');
  const responses = await Promise.all([request('', body), request('', body)]);
  expect(responses.map(res => res.status).sort()).toEqual([200, 201]);
  expect(await prisma.capacityException.count({ where: { date: body.date } })).toBe(1);
  expect((await request('', { ...body, eventId: randomUUID() })).status).toBe(200);
  expect((await request('', { ...body, nextAction: 'Andere inhoud' })).status).toBe(409);
  const list = await (await request(`?date=${body.date}`)).json();
  expect(list.data).toHaveLength(1);
});

it('rejects reused IDs, stale plans, absent plans and plans with no shortage', async () => {
  const body = input('2026-12-26');
  expect((await request('', body)).status).toBe(201);
  expect((await request('', { ...body, date: '2026-12-27' })).status).toBe(409);
  expect((await request('', { ...input('2026-12-27'), version: 2 })).status).toBe(409);
  expect((await request('', input('2026-12-29'))).status).toBe(404);
  expect((await request('', input('2026-12-28'))).status).toBe(409);
});

it('does not send an event when local persistence fails', async () => {
  const count = received.length;
  const spy = vi.spyOn(prisma, '$transaction').mockRejectedValueOnce(new Error('database unavailable'));
  try { expect((await request('', input('2026-12-27'))).status).toBe(503); }
  finally { spy.mockRestore(); }
  expect(received).toHaveLength(count);
  expect(await prisma.capacityException.findFirst({ where: { date: '2026-12-27' } })).toBeNull();
});

it('leaves the immutable exception snapshot intact when planning changes', async () => {
  await prisma.capacityPlan.update({ where: { date: '2026-12-24' }, data: { available: 140, version: { increment: 1 } } });
  const result = await (await request('?date=2026-12-24')).json();
  expect(result.data[0].shortage).toBe(20);
  expect(result.data[0].planVersion).toBe(1);
});

it('requires identity and required owner/action without accepting client-supplied shortage', async () => {
  expect((await request('', input('2026-12-27'), 'bad')).status).toBe(401);
  expect((await request('', { ...input('2026-12-27'), owner: ' ' })).status).toBe(422);
  expect((await request('', { ...input('2026-12-27'), nextAction: '' })).status).toBe(422);
  const response = await request('', { ...input('2026-12-27'), shortage: 999, source: 'webshop', createdById: 'other' });
  expect((await response.json()).data.shortage).toBe(20);
});

it('reports unknown exceptions and invalid date filters', async () => {
  expect((await request(`/${randomUUID()}/retry`, {})).status).toBe(404);
  expect((await request('?date=invalid')).status).toBe(400);
});

it('returns a durable pending result before the gateway timeout when Control Tower does not respond', async () => {
  await prisma.capacityPlan.create({ data: { date: '2026-12-30', planned: 120, available: 100, updatedById: '8' } });
  receiverMode = 'timeout';
  try {
    const body = input('2026-12-30');
    const response = await fetch(baseUrl, { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(5000) });
    expect(response.status).toBe(201);
    expect((await response.json()).data).toMatchObject({ exceptionId: body.eventId, shortage: 20, syncStatus: 'PENDING' });
    expect((await prisma.capacityException.findUniqueOrThrow({ where: { id: body.eventId } })).deliveredAt).toBeNull();
  } finally { receiverMode = 'ack'; }
}, 10000);
