import express from 'express';
import { listShipments } from './services/shipments.js';

// Importing the app never opens a port or connects to a database.
export const app = express();
app.disable('x-powered-by');

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'dhl-service' });
});

app.get('/dhl/shipments', async (_req, res, next) => {
  try {
    const data = await listShipments();
    res.json({ data, meta: { count: data.length } });
  } catch (error) {
    next(error);
  }
});

app.use((_req, res) => {
  res.status(404).json({ error: 'Not found' });
});

app.use((error: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error(error);
  res.status(500).json({ error: 'Internal error' });
});
