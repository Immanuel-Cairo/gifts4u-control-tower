import { randomUUID } from 'node:crypto';
import type { OrderRequest } from '../validation.js';

export interface OrderRecord {
  id: string;
  orderNumber: string;
  customerType: 'B2B' | 'B2C';
  sku: string;
  quantity: number;
  promisedDeliveryDate: string;
}

export interface OrderWriter {
  create(order: OrderRecord): Promise<void>;
}

export interface EventPublisher {
  publish(event: unknown): Promise<void>;
}

export interface AcceptOrderResult {
  orderId: string;
  eventId: string;
  status: 'Order Received';
  synchronization: 'pending' | 'delivered';
}

export interface AcceptOrderDeps {
  orders: OrderWriter;
  events: EventPublisher;
}

/**
 * Stores the accepted order and publishes order.received. A failed handover
 * stays visible as 'pending' — it is never reported as a confirmed delivery.
 */
export async function acceptOrder(input: OrderRequest, deps: AcceptOrderDeps): Promise<AcceptOrderResult> {
  const orderId = randomUUID();
  const eventId = randomUUID();
  const [line] = input.lines;
  const orderNumber = `GS-${Date.now()}`;

  await deps.orders.create({
    id: orderId,
    orderNumber,
    customerType: input.customerType,
    sku: line.sku,
    quantity: line.quantity,
    promisedDeliveryDate: input.promisedDeliveryDate,
  });

  const event = {
    eventId,
    type: 'order.received',
    source: 'webshop',
    occurredAt: new Date().toISOString(),
    orderId,
    data: {
      customerType: input.customerType,
      lines: input.lines,
      designVersion: input.designVersion,
      promisedDeliveryDate: input.promisedDeliveryDate,
    },
  };

  let synchronization: AcceptOrderResult['synchronization'] = 'delivered';
  try {
    await deps.events.publish(event);
  } catch (error) {
    synchronization = 'pending';
    console.warn('Control Tower handover failed; order stays pending.', error);
  }

  return { orderId, eventId, status: 'Order Received', synchronization };
}
