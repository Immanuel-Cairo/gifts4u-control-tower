import { Router } from 'express';
import type { PrismaClient } from '../generated/prisma/client.js';
import { TransportService } from '../services/TransportService.js';

export function transportRouter(db: PrismaClient) {
  const router = Router();
  const service = new TransportService(db);
  router.get('/', async (_req, res, next) => {
    try {
      res.json(await service.overview());
    } catch (error) {
      next(error);
    }
  });

  router.post('/:id/status', async (req, res, next) => {
    const id = Number(req.params.id);
    const { status, version, changedBy } = req.body ?? {};
    if (
      !Number.isSafeInteger(id) ||
      id < 1 ||
      !Number.isSafeInteger(version) ||
      version < 0 ||
      typeof changedBy !== 'string' ||
      !changedBy.trim() ||
      changedBy.length > 80 ||
      !['PLANNED', 'RECEIVED', 'SENT', 'DELIVERED', 'FAILED'].includes(status)
    ) {
      res.status(400).json({ error: { message: 'Controleer je naam, zending en status.' } });
      return;
    }
    try {
      const code = await service.change(id, version, status, changedBy.trim());
      if (code === 200) res.json({ data: { id, status } });
      else if (code === 422) {
        res.status(422).json({ error: { message: 'Bevestig eerst de ophaling via Ontvangen door DHL.' } });
      } else
        res
          .status(code)
          .json({
            error: {
              message:
                code === 404
                  ? 'Onbekende zending.'
                  : 'Deze stap is niet meer mogelijk. Controleer de actuele status.',
            },
          });
    } catch (error) {
      next(error);
    }
  });
  return router;
}
