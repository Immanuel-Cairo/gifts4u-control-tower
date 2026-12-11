import { execFileSync } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import jwt from 'jsonwebtoken';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { createPrismaClient } from '../src/lib/prisma.js';
import { createApp } from '../src/app.js';

const secret = 'capacity-test-only';
const token = jwt.sign({ sub: 7, role: 'DHL' }, secret, { expiresIn: '1h' });
let directory: string;
let prisma: ReturnType<typeof createPrismaClient>;
let server: Server;
let baseUrl: string;

beforeAll(async () => {
  directory = await mkdtemp(join(tmpdir(), 'dhl-capacity-test-'));
  const databaseUrl = `file:${join(directory, 'capacity.sqlite').replaceAll('\\', '/')}`;
  for (const args of [['scripts/prepare-database.js'], [resolve('node_modules/prisma/build/index.js'), 'migrate', 'deploy']]) {
    execFileSync(process.execPath, args, { env: { ...process.env, DATABASE_URL: databaseUrl }, stdio: 'pipe', timeout: 60000 });
  }
  prisma = createPrismaClient(databaseUrl);
  await new Promise<void>((done) => { server = createApp(prisma, secret).listen(0, '127.0.0.1', done); });
  baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}/dhl/capacity`;
}, 60000);
afterAll(async () => {
  if (server) await new Promise<void>((done) => server.close(() => done()));
  await prisma?.$disconnect();
  if (directory) await rm(directory, { recursive: true, force: true });
});

function request(date: string, body?: unknown, session = token) {
  return fetch(`${baseUrl}?date=${date}`, {
    method: body === undefined ? 'GET' : 'PUT',
    headers: { Authorization: `Bearer ${session}`, 'Content-Type': 'application/json' },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
}

it('persists 120 planned and 100 available on 2026-12-24 and shows a shortage of 20', async () => {
  const saved = await request('2026-12-24', { planned: 120, available: 100, version: 0 });
  expect(saved.status).toBe(201);
  const response = await request('2026-12-24');
  expect(response.status).toBe(200);
  expect(response.headers.get('cache-control')).toBe('no-store');
  expect(await response.json()).toMatchObject({ date: '2026-12-24', planned: 120, available: 100, shortage: 20, version: 1 });
  expect((await prisma.capacityPlan.findUniqueOrThrow({ where: { date: '2026-12-24' } })).updatedById).toBe('7');
});

it.each([[0, 0], [100, 100], [80, 100]])('does not report a negative shortage for %i planned / %i available', async (planned, available) => {
  const response = await request(`2027-01-${String(planned === 0 ? 1 : planned === 100 ? 2 : 3).padStart(2, '0')}`, { planned, available, version: 0 });
  expect(response.status).toBe(201);
  expect((await response.json()).shortage).toBe(0);
});

it('distinguishes unplanned dates from a confirmed zero plan', async () => {
  expect((await request('2028-03-01')).status).toBe(404);
});

it.each(['', '2026-02-29', '2026-13-01', '2026-1-01', '2026-12-24&date=2026-12-25'])('rejects invalid planning date %s', async (date) => {
  expect((await request(date)).status).toBe(400);
});

it.each([{ planned: -1, available: 1, version: 0 }, { planned: 1.5, available: 1, version: 0 }, { planned: '120', available: 100, version: 0 }, { planned: 1000001, available: 0, version: 0 }, { planned: 10, available: 5 }])('rejects invalid planning figures', async (body) => {
  expect((await request('2028-02-29', body)).status).toBe(422);
});

it('rejects concurrent overwrites and keeps dates independent', async () => {
  await request('2027-02-01', { planned: 10, available: 5, version: 0 });
  const outcomes = await Promise.all([
    request('2027-02-01', { planned: 20, available: 5, version: 1 }),
    request('2027-02-01', { planned: 30, available: 5, version: 1 }),
  ]);
  expect(outcomes.map((response) => response.status).sort()).toEqual([200, 409]);
  expect((await (await request('2027-02-01')).json()).version).toBe(2);
  expect((await request('2027-02-02')).status).toBe(404);
  expect((await request('2027-02-01', { planned: 0, available: 0, version: 0 })).status).toBe(409);
});

it('requires a valid DHL identity for viewing and changing plans', async () => {
  expect((await request('2027-03-01', undefined, 'invalid')).status).toBe(401);
  const user = jwt.sign({ sub: 7, role: 'USER' }, secret, { expiresIn: '1h' });
  expect((await request('2027-03-01', { planned: 10, available: 5, version: 0 }, user)).status).toBe(403);
  expect(await prisma.capacityPlan.findUnique({ where: { date: '2027-03-01' } })).toBeNull();
});

it('rejects malformed or oversized JSON with the standard error envelope', async () => {
  for (const [body, status] of [['{bad', 400], ['null', 400], [JSON.stringify({ padding: 'x'.repeat(66000) }), 413]] as const) {
    const response = await fetch(`${baseUrl}?date=2027-03-01`, { method: 'PUT', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body });
    expect(response.status).toBe(status);
    expect((await response.json()).error.code).toBe('INVALID_BODY');
  }
});
