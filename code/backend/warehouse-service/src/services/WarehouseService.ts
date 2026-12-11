import {prisma} from '../lib/prisma.js';

export class WarehouseService {
    async getAllBlankProducts() {
        //alle blankProducts ophalen
        return []
    }

    async CreateBlankProduct(){
        // Aanmaken van een nieuwe blank product
    }

    async getBlankProducts() {
        return prisma.blankProduct.findMany()
    }
}

export const warehouseService = new WarehouseService();