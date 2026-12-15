import 'dotenv/config'
import { PrismaClient } from '../src/generated/prisma/client.js';
import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3';

const adapter = new PrismaBetterSqlite3({
    url: process.env.DATABASE_URL || 'file: ./data/database.sqlite',
});
const prisma = new PrismaClient({ adapter });

/**
 * Demo-voorraad die de webshop-catalogus volgt (SKU = `<code> <maat> <kleur>`).
 * Dekbedovertrekken (code 05) staan bewust op 0 om een tekort te kunnen tonen.
 */
const CATALOG = [
    {code: '01', name: 'Knuffelbeer', sizes: ['S', 'M', 'L'], colors: ['B', 'W']},
    {code: '02', name: 'Fotomok', sizes: ['M', 'L'], colors: ['W', 'Z']},
    {code: '03', name: 'T-shirt', sizes: ['S', 'M', 'L'], colors: ['W', 'P', 'Z']},
    {code: '04', name: 'Sierkussen', sizes: ['M', 'L'], colors: ['W', 'P']},
    {code: '05', name: 'Dekbedovertrek', sizes: ['M', 'L'], colors: ['W']},
    {code: '06', name: 'Telefoonhoesje', sizes: ['S', 'M', 'L'], colors: ['Z', 'W', 'P']},
] as const;

async function main() {
    console.log('Starting database seed...');

    // History wordt via onDelete: Cascade automatisch mee verwijdered
    await prisma.blankProduct.deleteMany();

    // await prisma.blankProduct.create({
    //     data: {
    //         sku: 'MUG-WHITE-330',
    //         name: 'Filler',
    //         price: 10.30,
    //         stockQuantity: 100,
    //         status: 'AVAILABLE'
    //     },
    // });
    // await prisma.blankProduct.create({
    //     data: {
    //         sku: 'TSHIRT-BLACK-M',
    //         name: 'Filler',
    //         price: 15,
    //         stockQuantity: 75,
    //         status: 'AVAILABLE'
    //     },
    // });
    // await prisma.blankProduct.create({
    //     data: {
    //         sku: 'TEDDYBEAR-BROWN-S',
    //         name: 'Filler',
    //         price: 12.75,
    //         stockQuantity: 50,
    //         status: 'AVAILABLE'
    //     },
    // });
    // await prisma.blankProduct.create({
    //     data: {
    //         sku: 'DECCUSHION-PINK-M',
    //         name: 'Filler',
    //         price: 11.35,
    //         stockQuantity: 65,
    //         status: 'AVAILABLE'
    //     },
    // });
    // await prisma.blankProduct.create({
    //     data: {
    //         sku: 'DUVETCOVER-WHITE-M',
    //         name: 'Filler',
    //         price: 19.25,
    //         stockQuantity: 80,
    //         status: 'AVAILABLE'
    //     },
    // });
    // await prisma.blankProduct.create({
    //     data: {
    //         sku: 'PHONECASE-BLACK-S',
    //         name: 'Filler',
    //         price: 22,
    //         stockQuantity: 45,
    //         status: 'AVAILABLE'
    //     },
    // });
    let created = 0;
    for (const product of CATALOG) {
        for (const size of product.sizes) {
            for (const color of product.colors) {
                const outOfStock = product.code === '05';
                await prisma.blankProduct.create({
                    data: {
                        sku: `${product.code} ${size} ${color}`,
                        name: product.name,
                        price: 10,
                        stockQuantity: outOfStock ? 0 : 100,
                        status: outOfStock ? 'OUT_OF_STOCK' : 'AVAILABLE',
                    },
                });
                created++;
            }
        }
    }

    console.log('Database seeded successfully.');
    console.log(`Created ${created} blank products.`);
}

main()
    .catch((e) => {
        console.error('Seed failed:', e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
