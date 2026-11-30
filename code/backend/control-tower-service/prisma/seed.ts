import 'dotenv/config';
import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3';
import { PrismaClient } from '../src/generated/prisma/client.js';
import { databaseUrl } from '../database-url.js';
import { projectOrder } from '../src/services/orderProjection.js';
import { canonical } from '../src/validation.js';

const prisma = new PrismaClient({ adapter: new PrismaBetterSqlite3({ url: databaseUrl }) });

const demoOrders = [
  {
    orderId: '3f7d1c60-0d24-4f2a-9a01-111111111111',
    eventId: '8c2a4f10-6b3d-4e91-8b22-222222222222',
    customerType: 'B2B' as const,
    sku: 'MUG-WHITE',
    quantity: 40,
    designVersion: 'design-demo-v1',
    promisedDeliveryDate: '2099-12-10',
    exceptions: [],
  },
  {
    orderId: '7a9e2b31-4c85-4d16-b7c3-333333333333',
    eventId: '2b6f8d40-9c17-4a52-8333-444444444444',
    customerType: 'B2C' as const,
    sku: 'TSHIRT-BLACK-M',
    quantity: 1,
    designVersion: 'design-demo-v2',
    promisedDeliveryDate: '2099-12-14',
    exceptions: [
      {
        exceptionId: '9e1c5a70-2d84-4b13-9f55-555555555555',
        cause: 'Printmachine buiten gebruik',
        owner: 'printz',
        urgency: 'high',
        state: 'open',
      },
    ],
  },
  {
    orderId: '5d4c8e22-1a76-4b39-8e44-666666666666',
    eventId: '6f3b1d90-7c28-4e65-a177-777777777777',
    customerType: 'B2B' as const,
    sku: 'MUG-WHITE',
    quantity: 15,
    designVersion: 'design-demo-v3',
    promisedDeliveryDate: '2099-12-20',
    exceptions: [],
  },
];

for (const order of demoOrders) {
  const event = {
    eventId: order.eventId,
    type: 'order.received' as const,
    source: 'webshop' as const,
    occurredAt: '2026-12-01T09:00:00Z',
    orderId: order.orderId,
    data: {
      customerType: order.customerType,
      lines: [{ sku: order.sku, quantity: order.quantity }],
      designVersion: order.designVersion,
      promisedDeliveryDate: order.promisedDeliveryDate,
    },
  };

  await prisma.receivedEvent.upsert({
    where: { source_eventId: { source: 'webshop', eventId: order.eventId } },
    update: {},
    create: {
      source: 'webshop',
      eventId: order.eventId,
      orderId: order.orderId,
      payload: canonical(event),
      receivedAt: new Date(),
    },
  });

  await prisma.orderView.upsert({
    where: { orderId: order.orderId },
    update: {},
    create: {
      orderId: order.orderId,
      viewJson: JSON.stringify({
        ...projectOrder(event, new Date()),
        exceptions: order.exceptions,
      }),
      updatedAt: new Date(),
    },
  });
}

console.log(`Seeded ${demoOrders.length} demo orders into the Control Tower.`);
await prisma.$disconnect();
