import { canonical, HttpError, parseOrderEvent } from '../validation.js';
import { projectOrder } from './orderProjection.js';

export interface StoredEvent {
  source: string;
  eventId: string;
  orderId: string;
  payload: string;
  receivedAt: Date;
}

/** Minimal transactional surface the intake service needs from persistence. */
export interface IntakeTx {
  findPayloadByIdentity(source: string, eventId: string): Promise<string | null>;
  hasOrder(orderId: string): Promise<boolean>;
  insertEvent(event: StoredEvent): Promise<void>;
  insertOrderView(orderId: string, view: unknown): Promise<void>;
}

export interface IntakeStore {
  transaction<T>(work: (tx: IntakeTx) => Promise<T>): Promise<T>;
}

export interface IntakeResult {
  eventId: string;
  orderId: string;
  duplicate: boolean;
}

export interface IntakeService {
  receive(body: unknown): Promise<IntakeResult>;
}

/**
 * Accepts one event per order in this demo slice. A repeated event ID with the
 * same content is a retry; a changed payload or a second init event is a conflict.
 */
export function createIntakeService(store: IntakeStore): IntakeService {
  return {
    async receive(body: unknown): Promise<IntakeResult> {
      const event = parseOrderEvent(body);
      const payload = canonical(event);
      const receivedAt = new Date();

      return store.transaction(async (tx) => {
        const existing = await tx.findPayloadByIdentity(event.source, event.eventId);
        if (existing !== null) {
          if (existing !== payload) {
            throw new HttpError(409, 'EVENT_CONFLICT', 'Dit event-ID is al gebruikt met andere inhoud.');
          }
          return { eventId: event.eventId, orderId: event.orderId, duplicate: true };
        }

        if (await tx.hasOrder(event.orderId)) {
          throw new HttpError(409, 'ORDER_ALREADY_RECEIVED', 'Voor deze order is al een init-event ontvangen.');
        }

        await tx.insertEvent({
          source: event.source,
          eventId: event.eventId,
          orderId: event.orderId,
          payload,
          receivedAt,
        });
        await tx.insertOrderView(event.orderId, projectOrder(event, receivedAt));

        return { eventId: event.eventId, orderId: event.orderId, duplicate: false };
      });
    },
  };
}
