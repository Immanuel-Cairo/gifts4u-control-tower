import type { IntakeStore, IntakeTx, StoredEvent } from '../../src/services/orderIntake.js';

export interface MemoryIntakeStore extends IntakeStore {
  events: StoredEvent[];
  views: Map<string, unknown>;
}

export function createMemoryIntakeStore(): MemoryIntakeStore {
  const events: StoredEvent[] = [];
  const views = new Map<string, unknown>();
  return {
    events,
    views,
    async transaction<T>(work: (tx: IntakeTx) => Promise<T>): Promise<T> {
      const snapshot = [...events];
      try {
        return await work({
          async findPayloadByIdentity(source, eventId) {
            return events.find((event) => event.source === source && event.eventId === eventId)?.payload ?? null;
          },
          async hasOrder(orderId) {
            return events.some((event) => event.orderId === orderId);
          },
          async insertEvent(event) {
            events.push(event);
          },
          async insertOrderView(orderId, view) {
            views.set(orderId, view);
          },
        });
      } catch (error) {
        events.length = 0;
        events.push(...snapshot);
        views.clear();
        throw error;
      }
    },
  };
}
