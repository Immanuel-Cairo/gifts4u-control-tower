import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { readPort, readServiceKey } from '../src/config.js';

let server: Server;
let baseUrl: string;

beforeAll(async () => {
  await new Promise<void>((resolve) => {
    server = createApp().listen(0, '127.0.0.1', resolve);
  });
  baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});

afterAll(async () => {
  await new Promise<void>((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
});

it('exposes the Control Tower liveness healthcheck', async () => {
  const response = await fetch(`${baseUrl}/health`);
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ status: 'ok', service: 'control-tower-service' });
});

it('does not expose an order API before it is implemented', async () => {
  const response = await fetch(`${baseUrl}/control-tower/orders`);
  expect(response.status).toBe(404);
});

it('validates startup configuration', () => {
  expect(readPort()).toBe(4004);
  expect(() => readServiceKey('too-short')).toThrow('at least 24 characters');
  expect(readServiceKey('a-long-enough-local-demo-key-12345')).toContain('local-demo');
});
