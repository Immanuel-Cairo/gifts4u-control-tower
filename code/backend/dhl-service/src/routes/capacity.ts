import express, { Router, type ErrorRequestHandler } from 'express';
import type { PrismaClient } from '../generated/prisma/client.js';
import { CapacityConflict, CapacityService, isPlanningDate } from '../services/CapacityService.js';
import { CapacityExceptionService, ExceptionConflict, PlanningNotFound, type ControlTowerTarget } from '../services/CapacityExceptionService.js';

export function createCapacityRouter(prisma: PrismaClient, target?: ControlTowerTarget) {
  const router = Router();
  const service = new CapacityService(prisma);
  const exceptions = new CapacityExceptionService(prisma, target);
  router.use('/capacity', express.json({ limit: '64kb' }));

  router.get('/capacity/exceptions', async (req, res) => {
    if (!isPlanningDate(req.query.date)) {
      res.status(400).json({ error: { code: 'INVALID_DATE', message: 'Provide one valid date' } });
      return;
    }
    try { res.json({ data: await exceptions.list(req.query.date) }); }
    catch { res.status(503).json({ error: { code: 'UNAVAILABLE', message: 'Exceptions could not be loaded' } }); }
  });

  router.post('/capacity/exceptions', async (req, res) => {
    const body = req.body as Record<string, unknown> | null;
    const id = body?.eventId;
    const date = body?.date;
    const version = body?.version;
    const owner = body?.owner;
    const nextAction = body?.nextAction;
    if (typeof id !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)
      || !isPlanningDate(date) || typeof version !== 'number' || !Number.isSafeInteger(version) || version < 1
      || typeof owner !== 'string' || !owner.trim() || owner.length > 200
      || typeof nextAction !== 'string' || !nextAction.trim() || nextAction.length > 1000) {
      res.status(422).json({ error: { code: 'INVALID_EXCEPTION', message: 'Provide eventId, date, current version, owner and nextAction' } });
      return;
    }
    try {
      const result = await exceptions.record({ eventId: id, date, version, owner: owner.trim(), nextAction: nextAction.trim() }, res.locals.actorId as string);
      res.status(result.duplicate ? 200 : 201).json(result);
    } catch (error) {
      const status = error instanceof ExceptionConflict ? 409 : error instanceof PlanningNotFound ? 404 : 503;
      res.status(status).json({ error: { code: status === 409 ? 'CONFLICT' : status === 404 ? 'NOT_PLANNED' : 'UNAVAILABLE', message: status === 409 ? 'Planning changed, no shortage, or conflicting exception' : 'Exception could not be registered' } });
    }
  });

  router.post('/capacity/exceptions/:id/retry', async (req, res) => {
    try {
      const result = await exceptions.retry(String(req.params.id));
      if (!result) { res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Exception not found' } }); return; }
      res.json({ data: result });
    } catch { res.status(503).json({ error: { code: 'UNAVAILABLE', message: 'Retry failed' } }); }
  });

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
