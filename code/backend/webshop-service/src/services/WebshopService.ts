import type { OrderSummary } from '../types/index.js';

export interface OrderReader {
  findMany(): Promise<Array<{
    orderNumber: string;
    customerType: string;
    sku: string;
    quantity: number;
    promisedDeliveryDate: Date;
  }>>;
}

export class WebshopService {
  constructor(private readonly reader?: OrderReader) {}

    async getAllOrders(): Promise<OrderSummary[]> {
      if (!this.reader) return [];
      const orders = await this.reader.findMany();
      return orders.map((order) => ({
        orderNumber: order.orderNumber,
        customerType: order.customerType === 'B2C' ? 'B2C' : 'B2B',
        sku: order.sku,
        quantity: order.quantity,
        promisedDeliveryDate: order.promisedDeliveryDate.toISOString().slice(0, 10),
      }));
    }
}

export const webshopService = new WebshopService();
