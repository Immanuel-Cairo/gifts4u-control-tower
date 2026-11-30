import { Router } from 'express';
import { asyncHandler } from '../middleware/errorHandling.js';
import { requireServiceKey } from '../middleware/serviceKey.js';
import type { IntakeService } from '../services/orderIntake.js';

export function createEventsRouter(service: IntakeService, serviceKey: string): Router {
  const router = Router();

  router.post(
    '/events',
    requireServiceKey(serviceKey),
    asyncHandler(async (req, res) => {
      const result = await service.receive(req.body);
      res.status(result.duplicate ? 200 : 201).json(result);
    }),
  );

  return router;
}
