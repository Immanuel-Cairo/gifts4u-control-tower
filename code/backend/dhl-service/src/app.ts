import express from 'express';
import jwt from 'jsonwebtoken';
import type { PrismaClient } from './generated/prisma/client.js';
import { createShipmentRouter } from './routes/shipments.js';
import { createCapacityRouter } from './routes/capacity.js';
import type { ControlTowerTarget } from './services/CapacityExceptionService.js';

// Creating the app never opens a port or connects to a database.
export function createApp(prisma: PrismaClient, jwtSecret: string | undefined, controlTower?: ControlTowerTarget) {
  const app = express();
  app.disable('x-powered-by');

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok', service: 'dhl-service' });
  });

  app.use('/dhl', (_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store');
    next();
  }, (req, res, next) => {
    if (!jwtSecret) {
      res.status(503).json({ error: { code: 'UNAVAILABLE', message: 'DHL authentication is not configured' } });
      return;
    }
    const authorization = req.headers.authorization;
    if (!authorization?.startsWith('Bearer ')) {
      res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'A valid session is required' } });
      return;
    }
    try {
      const identity = jwt.verify(authorization.slice(7), jwtSecret, { algorithms: ['HS256'] });
      if (typeof identity === 'string' || !identity.sub || typeof identity.exp !== 'number') {
        res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Invalid session' } });
        return;
      }
      if (identity.role !== 'DHL') {
        res.status(403).json({ error: { code: 'FORBIDDEN', message: 'DHL access is required' } });
        return;
      }
      res.locals.actorId = String(identity.sub);
      next();
    } catch {
      res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Invalid or expired session' } });
    }
  }, createShipmentRouter(prisma), createCapacityRouter(prisma, controlTower));

  app.use((_req, res) => {
    res.status(404).json({ error: 'Not found' });
  });

  return app;
}
