import 'dotenv/config';
import { PrismaClient } from '../src/generated/prisma/client.js';
import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3';

const adapter = new PrismaBetterSqlite3({
  url: process.env.DATABASE_URL || 'file:./data/database.sqlite',
});
const prisma = new PrismaClient({ adapter });

const WEB_SHOP_USER_ID = 'webshop-systeem';

async function main() {
  console.log('Starting database seed...');

  await prisma.order.deleteMany();

  await prisma.order.create({
    data: {
      orderNumber: 'WEB-DEMO-1001',
      expectedDeliveryDate: new Date('2026-12-20T12:00:00Z'),
      status: 'RECEIVED',
      lines: {
        create: [
          {
            sku: '02 M W',
            quantity: 2,
            photoName: 'foto.png',
            text: 'Voor mama',
            printJobId: 'demo-printjob-1',
            lineStatus: 'PRINT_REQUESTED',
          },
        ],
      },
      statusHistory: {
        create: [{ status: 'RECEIVED', changedById: WEB_SHOP_USER_ID }],
      },
    },
  });

  console.log('Database seeded successfully.');
}

main()
  .catch((e) => {
    console.error('Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
