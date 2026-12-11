import { Router } from 'express';
import type { PrismaClient } from '../generated/prisma/client.js';
import { ShipmentService } from '../services/ShipmentService.js';

export function createShipmentRouter(prisma: PrismaClient) {
  const router = Router();
  const service = new ShipmentService(prisma);

  router.get('/shipments', async (req, res) => {
    const orderId = req.query.orderId;
    if (typeof orderId !== 'string' || !orderId.trim() || orderId.length > 200) {
      res.status(400).json({ error: { code: 'INVALID_ORDER_ID', message: 'Provide one orderId (1-200 characters)' } });
      return;
    }
    try {
      const data = await service.findByOrder(orderId.trim());
      res.json({ data, meta: { count: data.length } });
    } catch {
      res.status(503).json({ error: { code: 'UNAVAILABLE', message: 'Shipments could not be loaded' } });
    }
  });

  router.get('/shipments/:shipmentId', async (req, res) => {
    const shipmentId = req.params.shipmentId;
    if (typeof shipmentId !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(shipmentId)) {
      res.status(400).json({ error: { code: 'INVALID_SHIPMENT_ID', message: 'shipmentId must be a UUID' } });
      return;
    }
    try {
      const shipment = await service.findById(shipmentId);
      if (!shipment) {
        res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Shipment not found' } });
        return;
      }
      res.json(shipment);
    } catch {
      res.status(503).json({ error: { code: 'UNAVAILABLE', message: 'Shipment could not be loaded' } });
    }
  });

  return router;
}
