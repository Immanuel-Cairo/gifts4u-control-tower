import { Router } from 'express';
import { z } from 'zod';
import { webshopService } from '../services/index.js';
import { asyncHandler } from '../middleware/errorHandling.js';

export const webshopRouter = Router();

const createOrderSchema = z.object({
  orderNumber: z.string().trim().min(1),
  expectedDeliveryDate: z.string().trim().min(1),
  lines: z
    .array(
      z.object({
        sku: z.string().trim().min(1),
        quantity: z.number().int().positive(),
        photoName: z.string().optional(),
        text: z.string().optional(),
        printJobId: z.string().optional(),
        lineStatus: z.string().optional(),
      }),
    )
    .min(1),
});

webshopRouter.get(
  '/orders',
  asyncHandler(async (_req, res) => {
    const orders = await webshopService.getAllOrders();
    res.json({ data: orders, meta: { count: orders.length } });
  }),
);

webshopRouter.get(
  '/orders/:orderNumber',
  asyncHandler(async (req, res) => {
    const order = await webshopService.getOrderByNumber(req.params.orderNumber);
    if (!order) {
      res.status(404).json({ error: { code: 'ORDER_NOT_FOUND', message: 'Bestelling niet gevonden' } });
      return;
    }
    res.json({ data: order });
  }),
);

webshopRouter.post(
  '/orders',
  asyncHandler(async (req, res) => {
    const input = createOrderSchema.parse(req.body);
    const { order, created } = await webshopService.createOrder(input);
    res.status(created ? 201 : 200).json({ data: order });
  }),
);
