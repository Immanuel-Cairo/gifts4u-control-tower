import express, { Router, type ErrorRequestHandler } from 'express';
import type { PrismaClient } from '../generated/prisma/client.js';
import { CapacityConflict, CapacityService, isPlanningDate } from '../services/CapacityService.js';

export function createCapacityRouter(prisma: PrismaClient) {
  const router = Router();
  const service = new CapacityService(prisma);
  router.use('/capacity', express.json({ limit: '64kb' }));

  router.get('/capacity', async (req, res) => {
    if (!isPlanningDate(req.query.date)) {
      res.status(400).json({ error: { code: 'INVALID_DATE', message: 'Provide one valid date (YYYY-MM-DD)' } });
      return;
    }
    try {
      const plan = await service.findByDate(req.query.date);
      if (!plan) {
        res.status(404).json({ error: { code: 'NOT_PLANNED', message: 'No capacity plan exists for this date' } });
        return;
      }
      res.json(plan);
    } catch {
      res.status(503).json({ error: { code: 'UNAVAILABLE', message: 'Capacity could not be loaded' } });
    }
  });

  router.put('/capacity', async (req, res) => {
    if (!isPlanningDate(req.query.date)) {
      res.status(400).json({ error: { code: 'INVALID_DATE', message: 'Provide one valid date (YYYY-MM-DD)' } });
      return;
    }
    if (!req.is('application/json')) {
      res.status(415).json({ error: { code: 'INVALID_CONTENT_TYPE', message: 'Use application/json' } });
      return;
    }
    const body = req.body as Record<string, unknown> | null;
    const planned = body?.planned;
    const available = body?.available;
    const version = body?.version;
    if (![planned, available, version].every((v) => typeof v === 'number' && Number.isSafeInteger(v) && v >= 0)
      || (planned as number) > 1000000 || (available as number) > 1000000) {
      res.status(422).json({ error: { code: 'INVALID_PLAN', message: 'Use whole counts (0-1000000) and a non-negative version' } });
      return;
    }
    try {
      const plan = await service.save(req.query.date, planned as number, available as number, version as number, res.locals.actorId as string);
      res.status(version === 0 ? 201 : 200).json(plan);
    } catch (error) {
      const conflict = error instanceof CapacityConflict;
      res.status(conflict ? 409 : 503).json({ error: {
        code: conflict ? 'CONFLICT' : 'UNAVAILABLE',
        message: conflict ? 'Planning changed; reload before saving' : 'Capacity could not be saved',
      } });
    }
  });

  const parseError: ErrorRequestHandler = (error: { type?: string }, _req, res, _next) => {
    const tooLarge = error.type === 'entity.too.large';
    res.status(tooLarge ? 413 : 400).json({ error: { code: 'INVALID_BODY', message: tooLarge ? 'Body exceeds 64 KiB' : 'Invalid JSON body' } });
  };
  router.use(parseError);
  return router;
}
