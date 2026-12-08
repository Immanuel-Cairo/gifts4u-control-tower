import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { app } from '../src/app.js';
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

it('exposes the Hongkong service liveness healthcheck over HTTP', async () => {
  const response = await fetch(`${baseUrl}/health`);
  expect(response.status).toBe(200);
  expect(response.headers.get('content-type')).toContain('application/json');
  expect(await response.json()).toEqual({ status: 'ok', service: 'hongkong-service' });
});

it('does not claim an unimplemented import API exists', async () => {
  const response = await fetch(`${baseUrl}/import/shipments`);
  expect(response.status).toBe(404);
  expect(await response.json()).toEqual({ error: 'Not found' });
});

describe('port configuration', () => {
  it('supports the default and a configured TCP port', () => {
    expect(readPort()).toBe(4004);
    expect(readPort('4504')).toBe(4504);
  });

  it.each(['', '0', '-1', '65536', '3.5', 'abc', '4004junk'])(
    'rejects invalid PORT %j',
    (value) => {
      expect(() => readPort(value)).toThrow('PORT must be an integer');
    },
  );
});
