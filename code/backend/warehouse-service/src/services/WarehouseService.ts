import {prisma} from '../lib/prisma.js';

export type StockInfo = {
    sku: string;
    stockQuantity: number;
    status: string;
    /** True als de SKU beschikbaar is én er minimaal één stuk op voorraad ligt. */
    available: boolean;
};

export class WarehouseService {
    async getAllBlankProducts() {
        return this.getBlankProducts();
    }

    async getBlankProducts() {
        return prisma.blankProduct.findMany()
    }

    /** Actuele voorraad van één SKU, of null als de SKU onbekend is. */
    async getStockBySku(sku: string): Promise<StockInfo | null> {
        const product = await prisma.blankProduct.findUnique({where: {sku}});
        if (!product) return null;

        return {
            sku: product.sku,
            stockQuantity: product.stockQuantity,
            status: product.status,
            available: product.status === 'AVAILABLE' && product.stockQuantity > 0,
        };
    }

    async CreateBlankProduct(){
        // Aanmaken van een nieuwe blank product
    }
}

export const warehouseService = new WarehouseService();
