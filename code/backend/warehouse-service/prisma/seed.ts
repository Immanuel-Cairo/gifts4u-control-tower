import 'dotenv/config'
import { PrismaClient } from '../src/generated/prisma/client.js';
import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3';

const adapter = new PrismaBetterSqlite3({
    url: process.env.DATABASE_URL || 'file: ./data/database.sqlite',
});
const prisma = new PrismaClient({ adapter });

const WAREHOUSE_USER_ID = 'magazijn-medewerker-1';

async function main() {
    console.log('Starting database seed...');

    // History wordt via onDelete: Cascade automatisch mee verwijdered
    await prisma.blankProduct.deleteMany();

    await prisma.blankProduct.create({
        data: {
            sku: 'MUG-WHITE-330',
            name: 'Filler',
            price: 10.30,
            stockQuantity: 100,
            status: 'AVAILABLE'
        },
    });

    console.log('Database seeded successfully.');
    console.log('Created 1 blank product.');
}

main()
    .catch((e) => {
        console.error('Seed failed:', e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });