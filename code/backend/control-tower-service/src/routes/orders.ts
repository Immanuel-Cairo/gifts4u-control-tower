import { Router } from 'express';
import { asyncHandler } from '../middleware/errorHandling.js';
import type { OrderQueries } from '../services/orderQueries.js';

export function createOrdersRouter(queries: OrderQueries): Router {
  const router = Router();

  router.get(
    '/orders',
    asyncHandler(async (_req, res) => {
      const data = await queries.list();
      res.json({ data, meta: { count: data.length } });
    }),
  );

  router.get(
    '/orders/:orderId',
    asyncHandler(async (req, res) => {
      res.json(await queries.get(req.params.orderId));
    }),
  );

  return router;
}
