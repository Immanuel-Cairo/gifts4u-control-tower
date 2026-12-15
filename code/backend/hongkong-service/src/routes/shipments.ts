import { Router } from 'express';
import type { PrismaClient } from '../generated/prisma/client.js';
import { z } from 'zod';
import { ImportShipmentService } from '../services/ImportShipmentService.js';

const createShipmentSchema = z.object({
  supplier: z.string().trim().min(1, 'Supplier is required'),
  shipmentReference: z.string().trim().min(1, 'Shipment reference is required'),
  lines: z.array(z.object({
    sku: z.string().trim().min(1, 'SKU is required'),
    quantity: z.number().int().positive('Quantity must be a positive integer'),
  })).min(1, 'At least one SKU line is required'),
});

export function createShipmentsRouter(database: PrismaClient) {
  const router = Router();
  const service = new ImportShipmentService(database);

  router.get('/', async (_req, res, next) => {
    try {
      const shipments = await service.getAll();
      res.json({ data: shipments, meta: { count: shipments.length } });
    } catch (error) {
      next(error);
    }
  });

  router.post('/', async (req, res, next) => {
    try {
      const input = createShipmentSchema.parse(req.body);
      const shipment = await service.create(input);
      res.status(201).json({ data: shipment });
    } catch (error) {
      next(error);
    }
  });

  return router;
}
