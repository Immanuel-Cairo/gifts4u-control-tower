import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { createPrismaClient } from '../src/lib/prisma.js';
const app = createApp(createPrismaClient('file::memory:'));
import { readPort } from '../src/config.js';

let server: Server;
let baseUrl: string;

beforeAll(async () => {
  await new Promise<void>((resolve) => {
    server = app.listen(0, '127.0.0.1', resolve);
  });
  baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});

afterAll(async () => {
  await new Promise<void>((resolve, reject) => {
    server.close((error) => error ? reject(error) : resolve());
  });
});

it('exposes the DHL liveness healthcheck over HTTP', async () => {
  const response = await fetch(`${baseUrl}/health`);
  expect(response.status).toBe(200);
  expect(response.headers.get('content-type')).toContain('application/json');
  expect(await response.json()).toEqual({ status: 'ok', service: 'dhl-service' });
});

it('rejects unknown routes', async () => {
  const response = await fetch(`${baseUrl}/unknown`);
  expect(response.status).toBe(404);
  expect(await response.json()).toEqual({ error: 'Not found' });
});

describe('port configuration', () => {
  it('supports the default and a configured TCP port', () => {
    expect(readPort()).toBe(4003);
    expect(readPort('4503')).toBe(4503);
  });

  it.each(['', '0', '-1', '65536', '3.5', 'abc', '4003junk'])('rejects invalid PORT %j', (value) => {
    expect(() => readPort(value)).toThrow('PORT must be an integer');
  });
});
