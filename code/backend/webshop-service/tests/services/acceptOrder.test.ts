import { describe, expect, it } from 'vitest';
import { acceptOrder, type OrderRecord } from '../../src/services/acceptOrder.js';
import { parseOrderRequest } from '../../src/validation.js';

const request = {
  customerType: 'B2B' as const,
  lines: [{ sku: 'MUG-WHITE', quantity: 10 }],
  designVersion: 'design-demo-v1',
  promisedDeliveryDate: '2099-12-01',
};

function deps() {
  const stored: OrderRecord[] = [];
  const published: unknown[] = [];
  return {
    stored,
    published,
    orders: { create: async (order: OrderRecord) => { stored.push(order); } },
    events: { publish: async (event: unknown) => { published.push(event); } },
  };
}

describe('order request validation', () => {
  it('accepts a single-line demo order', () => {
    expect(parseOrderRequest(request)).toEqual(request);
  });

  it('rejects unknown fields and invalid quantities', () => {
    expect(() => parseOrderRequest({ ...request, deliveryAddress: {} })).toThrow('Ongeldige order');
    expect(() => parseOrderRequest({ ...request, lines: [{ sku: 'X', quantity: 0 }] })).toThrow('Ongeldige order');
  });
});

describe('acceptOrder', () => {
  it('stores the order and publishes order.received without restricted data', async () => {
    const d = deps();
    const result = await acceptOrder(request, d);

    expect(result).toMatchObject({ status: 'Order Received', synchronization: 'delivered' });
    expect(d.stored).toHaveLength(1);
    expect(d.published).toHaveLength(1);
    const event = d.published[0] as Record<string, unknown>;
    expect(event).toMatchObject({ type: 'order.received', source: 'webshop' });
    expect(JSON.stringify(event)).not.toContain('deliveryAddress');
  });

  it('reports a pending handover when the Control Tower is unavailable', async () => {
    const d = deps();
    d.events.publish = async () => { throw new Error('unavailable'); };
    const result = await acceptOrder(request, d);
    expect(result.synchronization).toBe('pending');
    expect(d.stored).toHaveLength(1);
  });
});
