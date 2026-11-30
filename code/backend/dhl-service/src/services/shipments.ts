import { createPrismaClient } from '../lib/prisma.js';
import { databaseUrl } from '../../database-url.js';

export interface ShipmentSummary {
  id: string;
  orderReference: string;
  phase: string;
  estimatedDeliveryAt: string | null;
}

const prisma = createPrismaClient(databaseUrl);

export async function listShipments(): Promise<ShipmentSummary[]> {
  const shipments = await prisma.shipment.findMany({ orderBy: { createdAt: 'desc' } });
  return shipments.map((shipment) => ({
    id: shipment.id,
    orderReference: shipment.orderReference,
    phase: shipment.phase,
    estimatedDeliveryAt: shipment.estimatedDeliveryAt?.toISOString() ?? null,
  }));
}
