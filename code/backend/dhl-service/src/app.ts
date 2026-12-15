import { transportRouter } from './routes/transport.js';
import type { PrismaClient } from './generated/prisma/client.js';
import express from 'express';

// Importing the app never opens a port or connects to a database.
export function createApp(client: PrismaClient) {
  const app = express();
  app.use(express.json());
  app.use('/dhl/shipments', transportRouter(client));
  app.disable('x-powered-by');

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok', service: 'dhl-service' });
  });

  app.use((_req, res) => {
    res.status(404).json({ error: 'Not found' });
  });
  return app;
}
