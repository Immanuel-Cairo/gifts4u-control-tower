import express, { type ErrorRequestHandler } from 'express';
import { createServer } from 'node:http';
import { timingSafeEqual } from 'node:crypto';
import { createStore } from './store.js';
import { partnerIdentity, requireAdministrator } from './partner-exceptions.js';
import { HttpError } from './validation.js';

export interface ControlTowerOptions {
  database?: string;
  serviceKey?: string;
  partnerKeys?: Record<string, string>;
  jwtSecret?: string;
  clock?: () => string;
}

export function createControlTower({
  database,
  serviceKey,
  partnerKeys = {},
  jwtSecret,
  clock,
}: ControlTowerOptions = {}) {
  const store = createStore(database, clock);
  const app = express();
  app.disable('x-powered-by');
  app.use((_req, res, next) => {
    res.set({
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    });
    next();
  });
  app.get('/health', (_req, res) => {
    res.json({ status: 'ok', service: 'control-tower-service' });
  });
  app.get('/control-tower/orders', (req, res) => {
    requireAdministrator(req, jwtSecret);
    res.json({ orders: store.orders() });
  });
  app.get('/control-tower/exceptions', (req, res) => {
    requireAdministrator(req, jwtSecret);
    const query = new URL(req.originalUrl, 'http://localhost').searchParams;
    if (
      [...query.keys()].some((key) => key !== 'state') ||
      query.getAll('state').length > 1 ||
      (query.has('state') && query.get('state') !== 'open')
    ) {
      throw new HttpError(
        400,
        'INVALID_FILTER',
        'Alleen state=open wordt ondersteund.',
      );
    }
    res.json({ data: store.exceptions.list() });
  });
  const json = express.json({ limit: '64kb', strict: false });
  app.post(
    '/control-tower/partner-events',
    (req, res, next) => {
      res.locals.identity = partnerIdentity(req, partnerKeys);
      next();
    },
    requireJson,
    json,
    (req, res) => {
      const result = store.exceptions.receive(req.body, res.locals.identity);
      res.status(result.duplicate ? 200 : 201).json(result);
    },
  );
  app.post(
    '/control-tower/events',
    (req, _res, next) => {
      if (!serviceKey || serviceKey.length < 24)
        throw new HttpError(
          503,
          'NOT_CONFIGURED',
          'Webshopontvangst is nog niet geconfigureerd.',
        );
      const supplied = req.headers['x-service-key'];
      if (
        typeof supplied !== 'string' ||
        Buffer.byteLength(supplied) !== Buffer.byteLength(serviceKey) ||
        !timingSafeEqual(Buffer.from(supplied), Buffer.from(serviceKey))
      ) {
        throw new HttpError(
          401,
          'SERVICE_AUTH',
          'Ongeldige service-identiteit.',
        );
      }
      next();
    },
    requireJson,
    json,
    (req, res) => {
      const result = store.receive(req.body);
      res.status(result.duplicate ? 200 : 201).json(result);
    },
  );
  app.use((_req, _res) => {
    throw new HttpError(404, 'NOT_FOUND', 'Niet gevonden.');
  });
  const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
    const parser = error as { type?: string };
    const failure =
      error instanceof HttpError
        ? error
        : parser.type === 'entity.too.large'
          ? new HttpError(
              413,
              'BODY_TOO_LARGE',
              'Bericht is groter dan 64 KiB.',
            )
          : parser.type === 'entity.parse.failed'
            ? new HttpError(400, 'INVALID_JSON', 'Ongeldige JSON.')
            : new HttpError(
                503,
                'UNAVAILABLE',
                'Verwerking tijdelijk niet beschikbaar; probeer later met dezelfde aanvraag-ID.',
              );
    res
      .status(failure.status)
      .json({ error: { code: failure.code, message: failure.message } });
  };
  app.use(errorHandler);
  const server = createServer(app);
  server.requestTimeout = 10000;
  server.headersTimeout = 10000;
  return { app, server, ...store };
}

const requireJson: express.RequestHandler = (req, _res, next) => {
  if (!req.is('application/json'))
    throw new HttpError(415, 'CONTENT_TYPE', 'Gebruik application/json.');
  next();
};
