import { HttpError } from '../validation.js';
import type { OrderView } from './orderProjection.js';

export interface ViewStore {
  list(): Promise<OrderView[]>;
  find(orderId: string): Promise<OrderView | null>;
}

export interface OrderQueries {
  list(): Promise<OrderView[]>;
  get(orderId: string): Promise<OrderView>;
}

export function createOrderQueries(store: ViewStore): OrderQueries {
  return {
    list: () => store.list(),
    async get(orderId: string) {
      const view = await store.find(orderId);
      if (!view) throw new HttpError(404, 'NOT_FOUND', 'Order niet gevonden in de Control Tower.');
      return view;
    },
  };
}
