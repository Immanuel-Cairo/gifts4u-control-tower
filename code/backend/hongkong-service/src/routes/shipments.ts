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
      const dhl = process.env.DHL_SERVICE_URL || 'http://localhost:4003';
      for (const { id, sku, quantity } of shipment.lines) {
        const response = await fetch(dhl + '/internal/transports', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(process.env.HANDOVER_TOKEN ? { Authorization: 'Bearer ' + process.env.HANDOVER_TOKEN } : {}),
          },
          body: JSON.stringify({
            orderId: shipment.shipmentReference, itemId: id, sku, quantity, leg: 'IMPORT',
          }),
          signal: AbortSignal.timeout(3000),
        }).catch(() => null);
        // De opgeslagen partij blijft beschikbaar voor herstel via de DHL-synchronisatie.
        if (!response?.ok) console.warn('DHL-aanmelding uitgesteld', id);
      }
      res.status(201).json({ data: shipment });
    } catch (error) {
      next(error);
    }
  });

  return router;
}
