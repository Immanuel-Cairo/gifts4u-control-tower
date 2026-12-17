import { prisma } from '../lib/prisma.js';
import type { CreateOrderInput, OrderSummary } from '../types/index.js';

const orderInclude = {
  lines: true,
  statusHistory: { orderBy: { changedAt: 'asc' as const } },
};

function toSummary(order: {
  orderNumber: string;
  expectedDeliveryDate: Date;
  status: string;
  receivedAt: Date;
  lines: Array<{
    id: string;
    sku: string;
    quantity: number;
    photoName: string | null;
    text: string | null;
    printJobId: string | null;
    lineStatus: string;
  }>;
}): OrderSummary {
  return {
    orderNumber: order.orderNumber,
    expectedDeliveryDate: order.expectedDeliveryDate.toISOString(),
    status: order.status,
    receivedAt: order.receivedAt.toISOString(),
    lines: order.lines.map((line) => ({
      id: line.id,
      sku: line.sku,
      quantity: line.quantity,
      photoName: line.photoName,
      text: line.text,
      printJobId: line.printJobId,
      lineStatus: line.lineStatus,
    })),
  };
}

export class WebshopService {
  async getAllOrders(): Promise<OrderSummary[]> {
    const orders = await prisma.order.findMany({
      include: orderInclude,
      orderBy: { createdAt: 'desc' },
    });
    return orders.map(toSummary);
  }

  async getOrderByNumber(orderNumber: string): Promise<OrderSummary | null> {
    const order = await prisma.order.findUnique({
      where: { orderNumber },
      include: orderInclude,
    });
    return order ? toSummary(order) : null;
  }

  async createOrder(input: CreateOrderInput): Promise<{ order: OrderSummary; created: boolean }> {
    const existing = await prisma.order.findUnique({
      where: { orderNumber: input.orderNumber },
      include: orderInclude,
    });
    if (existing) {
      return { order: toSummary(existing), created: false };
    }

    const order = await prisma.order.create({
      data: {
        orderNumber: input.orderNumber,
        expectedDeliveryDate: new Date(input.expectedDeliveryDate),
        status: 'RECEIVED',
        lines: {
          create: input.lines.map((line) => ({
            sku: line.sku,
            quantity: line.quantity,
            photoName: line.photoName ?? null,
            text: line.text ?? null,
            printJobId: line.printJobId ?? null,
            lineStatus: line.lineStatus ?? 'RECEIVED',
          })),
        },
        statusHistory: {
          create: [{ status: 'RECEIVED', changedById: 'webshop-service' }],
        },
      },
      include: orderInclude,
    });

    return { order: toSummary(order), created: true };
  }
}

export const webshopService = new WebshopService();
