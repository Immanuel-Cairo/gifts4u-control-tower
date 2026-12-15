import {prisma} from '../lib/prisma.js';
import type {PrintJobStatus} from '../generated/prisma/client.js';
import type {CreatePrintJobInput} from '../validation/schemas.js';

const withStatusHistory = {
    include: {statusHistory: {orderBy: {changedAt: 'asc' as const}}},
};

type PrintJobWithHistory = Awaited<ReturnType<PrintZService['getPrintJobs']>>[number];

export type UpdateStatusResult =
    | {ok: true; printJob: PrintJobWithHistory}
    | {ok: false; reason: 'NOT_FOUND' | 'LOCKED'};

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

    /**
     * Zet een printopdracht op een nieuwe status en schrijft die wijziging in de geschiedenis.
     * Een verzendklare opdracht is afgerond en kan niet meer worden aangepast.
     */
    async updateStatus(id: string, status: PrintJobStatus, changedById: string, description?: string): Promise<UpdateStatusResult> {
        const job = await prisma.printJob.findUnique({where: {id}, ...withStatusHistory});
        if (!job) return {ok: false, reason: 'NOT_FOUND'};
        if (job.status === 'READY_TO_SHIP') return {ok: false, reason: 'LOCKED'};
        if (job.status === status) return {ok: true, printJob: job};

        const now = new Date();
        const printJob = await prisma.printJob.update({
            where: {id},
            data: {
                status,
                printingStartedAt: status === 'PRINTING' && !job.printingStartedAt ? now : undefined,
                readyAt: status === 'READY_TO_SHIP' ? now : undefined,
                statusHistory: {
                    create: [{
                        status,
                        changedAt: now,
                        changedById,
                        description: status === 'FAILED' ? description : undefined,
                    }],
                },
            },
            ...withStatusHistory,
        });
        return {ok: true, printJob};
    }

    async CreateShipment() {
        // maak een nieuwe shipment waaneer de order klaar is om naar de klant te versturen
    }
}

export const printZService = new PrintZService();
