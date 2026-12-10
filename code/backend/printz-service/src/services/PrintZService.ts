import {prisma} from '../lib/prisma.js';
import {CreatePrintJobInput} from "../validation/schemas.js";

export class PrintZService {

    async getPrintJobs() {
        return prisma.printJob.findMany({
            include: {statusHistory: {orderBy: {changedAt: 'asc'}}}
        })
    }

    async create(data: CreatePrintJobInput) {
        return prisma.printJob.create({
            data: {
                ...data,
                statusHistory: {create: {status: 'RECEIVED', changedById: 'printz-medewerker-1'}}
            }
        })
    }

    async CreateShipment() {
        // maak een nieuwe shipment waaneer de order klaar is om naar de klant te versturen
    }
}

export const printZService = new PrintZService();
