export const eventId = '1da2c8ab-b12f-4ef9-9061-713da729eaf5';
export const orderId = 'f248ad63-a179-4075-9265-a0186b789a19';

export function orderReceived(overrides: Record<string, unknown> = {}) {
  return {
    eventId,
    type: 'order.received',
    source: 'webshop',
    occurredAt: '2026-12-01T10:00:00Z',
    orderId,
    data: {
      customerType: 'B2B',
      lines: [{ sku: 'MUG-WHITE', quantity: 10 }],
      designVersion: 'design-demo-v1',
      promisedDeliveryDate: '2099-12-01',
    },
    ...overrides,
  };
}

export const serviceKey = 'local-demo-service-key-change-me-1234567890';
