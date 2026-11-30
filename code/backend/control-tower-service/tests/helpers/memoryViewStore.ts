import type { OrderView } from '../../src/services/orderProjection.js';
import type { ViewStore } from '../../src/services/orderQueries.js';

export function createMemoryViewStore(views?: Map<string, unknown>): ViewStore {
  const stored = views ?? new Map<string, unknown>();
  return {
    async list() {
      return [...stored.values()].reverse() as OrderView[];
    },
    async find(orderId: string) {
      return (stored.get(orderId) as OrderView | undefined) ?? null;
    },
  };
}
