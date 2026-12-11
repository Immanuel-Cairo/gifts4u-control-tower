import {prisma} from '../lib/prisma.js';

export class PrintZService {

    async getPrintJobs() {
        return prisma.printJob.findMany({
            include: {statusHistory: {orderBy: {changedAt: 'asc'}}}
        })
    }

    async CreatePrintJob() {
        //maak een nieuwe printjop voor een item
    }

    async CreateShipment() {
        // maak een nieuwe shipment waaneer de order klaar is om naar de klant te versturen
    }
}

export const printZService = new PrintZService();
