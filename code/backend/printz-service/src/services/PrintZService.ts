import {prisma} from '../lib/prisma.js';

export type CreatePrintJobInput = {
    orderId: string;
    itemId: string;
    sku: string;
    designUrl: string;
};

const withStatusHistory = {
    include: {statusHistory: {orderBy: {changedAt: 'asc' as const}}},
};

export class PrintZService {

    async getPrintJobs() {
        return prisma.printJob.findMany(withStatusHistory)
    }

    /**
     * Maakt een printopdracht aan voor één orderregel. Idempotent op `itemId`:
     * een herhaald verzoek voor hetzelfde item levert de bestaande opdracht op.
     */
    async createPrintJob(input: CreatePrintJobInput) {
        const existing = await prisma.printJob.findUnique({
            where: {itemId: input.itemId},
            ...withStatusHistory,
        });
        if (existing) return existing;

        return prisma.printJob.create({
            data: {
                ...input,
                statusHistory: {
                    create: [{status: 'RECEIVED', changedById: 'webshop-service'}],
                },
            },
            ...withStatusHistory,
        });
    }

    async CreateShipment() {
        // maak een nieuwe shipment waaneer de order klaar is om naar de klant te versturen
    }
}

export const printZService = new PrintZService();
