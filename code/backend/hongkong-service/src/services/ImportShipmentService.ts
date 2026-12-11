import type { PrismaClient } from '../generated/prisma/client.js';

export interface ImportShipmentInput {
  supplier: string;
  shipmentReference: string;
  lines: Array<{
    sku: string;
    quantity: number;
  }>;
}

export class ImportShipmentService {
  constructor(private readonly database: PrismaClient) {}

  create(input: ImportShipmentInput) {
    return this.database.importShipment.create({
      data: {
        supplier: input.supplier,
        shipmentReference: input.shipmentReference,
        lines: { create: input.lines },
      },
      include: { lines: true },
    });
  }

  getAll() {
    return this.database.importShipment.findMany({
      include: { lines: true },
      orderBy: { createdAt: 'desc' },
    });
  }
}
