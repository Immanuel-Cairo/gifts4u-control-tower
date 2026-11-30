import type { IntakeStore, IntakeTx, StoredEvent } from '../../src/services/orderIntake.js';

export interface MemoryIntakeStore extends IntakeStore {
  events: StoredEvent[];
}

export function createMemoryIntakeStore(): MemoryIntakeStore {
  const events: StoredEvent[] = [];
  return {
    events,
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
        });
      } catch (error) {
        events.length = 0;
        events.push(...snapshot);
        throw error;
      }
    },
  };
}
