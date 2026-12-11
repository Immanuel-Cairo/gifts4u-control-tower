import 'dotenv/config';
import { PrismaClient } from '../src/generated/prisma/client.js';
import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3';

const adapter = new PrismaBetterSqlite3({
  url: process.env.DATABASE_URL || 'file:./data/database.sqlite',
});
const prisma = new PrismaClient({ adapter });

const PRINTZ_USER_ID = 'printz-medewerker-1';

async function main() {
  console.log('Starting database seed...');

  // History wordt via onDelete: Cascade automatisch mee verwijderd
  await prisma.printJob.deleteMany();

  // Order 1001: een mok en een T-shirt, elk met een eigen foto, dus twee printopdrachten
  await prisma.printJob.create({
    data: {
      orderId: 'order-1001',
      itemId: 'item-1001-1',
      sku: 'MUG-WHITE-330',
      designUrl: 'https://example.com/designs/item-1001-1.png',
      status: 'RECEIVED',
      receivedAt: new Date('2026-11-17T09:00:00Z'),
      statusHistory: {
        create: [
          { status: 'RECEIVED', changedAt: new Date('2026-11-17T09:00:00Z'), changedById: PRINTZ_USER_ID },
        ],
      },
    },
  });

  await prisma.printJob.create({
    data: {
      orderId: 'order-1001',
      itemId: 'item-1001-2',
      sku: 'TSHIRT-BLACK-M',
      designUrl: 'https://example.com/designs/item-1001-2.png',
      status: 'PRINTING',
      receivedAt: new Date('2026-11-17T09:00:00Z'),
      printingStartedAt: new Date('2026-11-18T10:30:00Z'),
      statusHistory: {
        create: [
          { status: 'RECEIVED', changedAt: new Date('2026-11-17T09:00:00Z'), changedById: PRINTZ_USER_ID },
          { status: 'PRINTING', changedAt: new Date('2026-11-18T10:30:00Z'), changedById: PRINTZ_USER_ID },
        ],
      },
    },
  });

  // Order 1002: een mok die klaar is om te verzenden
  await prisma.printJob.create({
    data: {
      orderId: 'order-1002',
      itemId: 'item-1002-1',
      sku: 'MUG-WHITE-330',
      designUrl: 'https://example.com/designs/item-1002-1.png',
      status: 'READY_TO_SHIP',
      receivedAt: new Date('2026-11-15T08:00:00Z'),
      printingStartedAt: new Date('2026-11-16T09:00:00Z'),
      readyAt: new Date('2026-11-16T15:00:00Z'),
      statusHistory: {
        create: [
          { status: 'RECEIVED', changedAt: new Date('2026-11-15T08:00:00Z'), changedById: PRINTZ_USER_ID },
          { status: 'PRINTING', changedAt: new Date('2026-11-16T09:00:00Z'), changedById: PRINTZ_USER_ID },
          { status: 'QUALITY_CHECK', changedAt: new Date('2026-11-16T14:00:00Z'), changedById: PRINTZ_USER_ID },
          { status: 'READY_TO_SHIP', changedAt: new Date('2026-11-16T15:00:00Z'), changedById: PRINTZ_USER_ID },
        ],
      },
    },
  });

  // Order 1003: een poster die meteen na ontvangst mislukt (bijv. onbruikbaar ontwerpbestand)
  await prisma.printJob.create({
    data: {
      orderId: 'order-1003',
      itemId: 'item-1003-1',
      sku: 'POSTER-A3',
      designUrl: 'https://example.com/designs/item-1003-1.png',
      status: 'FAILED',
      receivedAt: new Date('2026-11-18T08:15:00Z'),
      statusHistory: {
        create: [
          { status: 'RECEIVED', changedAt: new Date('2026-11-18T08:15:00Z'), changedById: PRINTZ_USER_ID },
          { status: 'FAILED', changedAt: new Date('2026-11-18T08:40:00Z'), changedById: PRINTZ_USER_ID },
        ],
      },
    },
  });

  // Order 1004: een T-shirt dat tijdens het printen mislukt
  await prisma.printJob.create({
    data: {
      orderId: 'order-1004',
      itemId: 'item-1004-1',
      sku: 'TSHIRT-WHITE-L',
      designUrl: 'https://example.com/designs/item-1004-1.png',
      status: 'FAILED',
      receivedAt: new Date('2026-11-17T12:00:00Z'),
      printingStartedAt: new Date('2026-11-18T09:00:00Z'),
      statusHistory: {
        create: [
          { status: 'RECEIVED', changedAt: new Date('2026-11-17T12:00:00Z'), changedById: PRINTZ_USER_ID },
          { status: 'PRINTING', changedAt: new Date('2026-11-18T09:00:00Z'), changedById: PRINTZ_USER_ID },
          { status: 'FAILED', changedAt: new Date('2026-11-18T09:25:00Z'), changedById: PRINTZ_USER_ID },
        ],
      },
    },
  });

  // Order 1005: een mok die wordt afgekeurd bij de kwaliteitscontrole
  await prisma.printJob.create({
    data: {
      orderId: 'order-1005',
      itemId: 'item-1005-1',
      sku: 'MUG-BLACK-330',
      designUrl: 'https://example.com/designs/item-1005-1.png',
      status: 'FAILED',
      receivedAt: new Date('2026-11-16T10:00:00Z'),
      printingStartedAt: new Date('2026-11-17T08:30:00Z'),
      statusHistory: {
        create: [
          { status: 'RECEIVED', changedAt: new Date('2026-11-16T10:00:00Z'), changedById: PRINTZ_USER_ID },
          { status: 'PRINTING', changedAt: new Date('2026-11-17T08:30:00Z'), changedById: PRINTZ_USER_ID },
          { status: 'QUALITY_CHECK', changedAt: new Date('2026-11-17T11:00:00Z'), changedById: PRINTZ_USER_ID },
          { status: 'FAILED', changedAt: new Date('2026-11-17T11:20:00Z'), changedById: PRINTZ_USER_ID },
        ],
      },
    },
  });

  console.log('Database seeded successfully.');
  console.log('Created 6 print jobs (3 failed).');
}

main()
  .catch((e) => {
    console.error('Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
