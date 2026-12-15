import { transportRouter } from './routes/transport.js';
import type { PrismaClient } from './generated/prisma/client.js';
import { TransportService } from './services/TransportService.js';
import express from 'express';

// Importing the app never opens a port or connects to a database.
export function createApp(client: PrismaClient) {
  const app = express();
  app.use(express.json());
  app.use('/dhl/shipments', transportRouter(client));
  const service = new TransportService(client);
  app.post('/internal/transports', async (req, res) => {
      const token = process.env.HANDOVER_TOKEN;
      if (req.get('origin') || (token && req.get('authorization') !== 'Bearer ' + token)) {
        res.sendStatus(403);
        return;
      }
    const { orderId, itemId, sku, leg, quantity = 1 } = req.body ?? {};
    if (!['IMPORT', 'PRINTZ', 'CUSTOMER'].includes(leg) ||
        ![orderId, itemId, sku].every((v) => typeof v === 'string' && v.trim()) ||
        !Number.isSafeInteger(quantity) || quantity < 1) {
      res.sendStatus(400);
      return;
    }
    const row = await service.register({ orderId, itemId, sku, quantity }, leg);
    res.json({ data: { id: row.id } });
  });
  app.disable('x-powered-by');

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok', service: 'dhl-service' });
  });

  app.use((_req, res) => {
    res.status(404).json({ error: 'Not found' });
  });
  return app;
}
