import 'dotenv/config';
import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3';
import { PrismaClient } from '../src/generated/prisma/client.js';
import { databaseUrl } from '../database-url.js';

const prisma = new PrismaClient({ adapter: new PrismaBetterSqlite3({ url: databaseUrl }) });

async function main() {
  await prisma.shipment.deleteMany();
  await prisma.shipment.createMany({
    data: [
      {
        orderReference: 'order-1002',
        recipientName: 'Demo Klant A',
        addressLine: 'Voorbeeldstraat 1',
        postalCode: '3511 AA',
        city: 'Utrecht',
        countryCode: 'NL',
        phase: 'IN_TRANSIT',
        estimatedDeliveryAt: new Date('2099-12-18T12:00:00Z'),
      },
      {
        orderReference: 'order-1003',
        recipientName: 'Demo Klant B',
        addressLine: 'Testdreef 2',
        postalCode: '2511 AB',
        city: 'Den Haag',
        countryCode: 'NL',
        phase: 'PENDING_PICKUP',
        estimatedDeliveryAt: new Date('2099-12-22T12:00:00Z'),
      },
    ],
  });
  console.log('Seeded 2 demo shipments.');
}

await main().finally(async () => prisma.$disconnect());
