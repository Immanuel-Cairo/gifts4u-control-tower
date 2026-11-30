import express from 'express';
import { errorHandler } from './middleware/errorHandling.js';
import { createEventsRouter } from './routes/events.js';
import type { IntakeService } from './services/orderIntake.js';

export interface AppOptions {
  intakeService: IntakeService;
  serviceKey: string;
}

// Importing the app never opens a port or connects to a database.
export function createApp(options?: AppOptions) {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '64kb' }));

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok', service: 'control-tower-service' });
  });

  if (options) {
    app.use('/control-tower', createEventsRouter(options.intakeService, options.serviceKey));
  }

  app.use((_req, res) => {
    res.status(404).json({ error: 'Not found' });
  });
  app.use(errorHandler);

  return app;
}
