import { prisma } from '../lib/prisma.js';

export interface PrintJobSummary {
  id: string;
  orderId: string;
  itemId: string;
  sku: string;
  status: string;
  receivedAt: string;
}

export class PrintZService {
    async getAllOrders(): Promise<PrintJobSummary[]> {
        const jobs = await prisma.printJob.findMany({orderBy: {receivedAt: 'desc'}});
        return jobs.map((job) => ({
            id: job.id,
            orderId: job.orderId,
            itemId: job.itemId,
            sku: job.sku,
            status: job.status,
            receivedAt: job.receivedAt.toISOString(),
        }));
    }
}

export const printZService = new PrintZService();
