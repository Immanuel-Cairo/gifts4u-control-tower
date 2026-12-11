import type { PrismaClient, Shipment } from '../generated/prisma/client.js';

const statuses = {
  PENDING_PICKUP: 'Planned',
  IN_TRANSIT: 'In Transit',
  DELIVERED: 'Delivered',
} as const;

// An explicit projection prevents future internal fields (e.g. artwork) leaking.
function presentShipment(shipment: Shipment) {
  return {
    shipmentId: shipment.id,
    orderId: shipment.orderReference,
    status: statuses[shipment.phase],
    eta: shipment.estimatedDeliveryAt?.toISOString() ?? null,
    destination: {
      recipientName: shipment.recipientName,
      addressLine: shipment.addressLine,
      postalCode: shipment.postalCode,
      city: shipment.city,
      countryCode: shipment.countryCode,
    },
  };
}

export class ShipmentService {
  constructor(private readonly prisma: PrismaClient) {}

  async findByOrder(orderId: string) {
    const shipments = await this.prisma.shipment.findMany({
      where: { orderReference: orderId },
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    });
    return shipments.map(presentShipment);
  }

  async findById(shipmentId: string) {
    const shipment = await this.prisma.shipment.findUnique({ where: { id: shipmentId } });
    return shipment ? presentShipment(shipment) : null;
  }
}
