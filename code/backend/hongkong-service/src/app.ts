import express from 'express';
import cors from 'cors';
import type { PrismaClient } from './generated/prisma/client.js';
import { prisma } from './lib/prisma.js';
import { createShipmentsRouter } from './routes/shipments.js';
import { errorHandler } from './middleware/errorHandling.js';

export function createApp(database: PrismaClient) {
  const app = express();

  app.disable('x-powered-by');
  app.use(express.json({ limit: '64kb' }));
  app.use(cors());

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok', service: 'hongkong-service' });
  });

  app.use('/import/shipments', createShipmentsRouter(database));
  app.use((_req, res) => {
    res.status(404).json({ error: 'Not found' });
  });
  app.use(errorHandler);

  return app;
}

export const app = createApp(prisma);
