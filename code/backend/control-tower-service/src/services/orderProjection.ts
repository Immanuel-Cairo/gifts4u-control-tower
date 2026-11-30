import type { OrderReceivedEvent } from '../validation.js';

/** Read model for the demo dashboard. Restricted delivery data is never copied here. */
export interface OrderView {
  orderId: string;
  eventId: string;
  status: 'Order Received';
  source: 'webshop';
  occurredAt: string;
  receivedAt: string;
  data: OrderReceivedEvent['data'];
  eta: string | null;
  exceptions: unknown[];
}

export function projectOrder(event: OrderReceivedEvent, receivedAt: Date): OrderView {
  return {
    orderId: event.orderId,
    eventId: event.eventId,
    status: 'Order Received',
    source: event.source,
    occurredAt: event.occurredAt,
    receivedAt: receivedAt.toISOString(),
    data: event.data,
    eta: null,
    exceptions: [],
  };
}
