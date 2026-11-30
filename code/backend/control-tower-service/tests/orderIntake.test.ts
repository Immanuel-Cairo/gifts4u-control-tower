import { describe, expect, it } from 'vitest';
import { createIntakeService } from '../src/services/orderIntake.js';
import { canonical, parseOrderEvent } from '../src/validation.js';
import { orderReceived } from './helpers/event.js';
import { createMemoryIntakeStore } from './helpers/memoryStore.js';

describe('order event validation', () => {
  it('parses the supported order.received slice', () => {
    const parsed = parseOrderEvent(orderReceived());
    expect(parsed.data.lines[0]).toEqual({ sku: 'MUG-WHITE', quantity: 10 });
  });

  it('rejects a delivery address, keeping restricted data out of the Control Tower', () => {
    const input = orderReceived();
    (input.data as Record<string, unknown>).deliveryAddress = { city: 'Demostad' };
    expect(() => parseOrderEvent(input)).toThrow('ontbrekende of onbekende velden');
  });

  it('rejects invalid quantities and other event types', () => {
    const badQuantity = orderReceived();
    (badQuantity.data as Record<string, unknown>).lines = [{ sku: 'MUG-WHITE', quantity: 0 }];
    expect(() => parseOrderEvent(badQuantity)).toThrow('quantity');
    expect(() => parseOrderEvent(orderReceived({ type: 'eta.updated' }))).toThrow('order.received');
  });

  it('canonicalises reordered JSON identically', () => {
    expect(canonical({ b: 1, a: 2 })).toBe(canonical({ a: 2, b: 1 }));
  });
});

describe('order intake', () => {
  it('accepts a new event once', async () => {
    const store = createMemoryIntakeStore();
    const service = createIntakeService(store);
    await expect(service.receive(orderReceived())).resolves.toEqual({
      eventId: '1da2c8ab-b12f-4ef9-9061-713da729eaf5',
      orderId: 'f248ad63-a179-4075-9265-a0186b789a19',
      duplicate: false,
    });
    expect(store.events).toHaveLength(1);
  });

  it('treats an exact retry as a duplicate without changing stored data', async () => {
    const store = createMemoryIntakeStore();
    const service = createIntakeService(store);
    await service.receive(orderReceived());
    await expect(service.receive(orderReceived())).resolves.toMatchObject({ duplicate: true });
    expect(store.events).toHaveLength(1);
  });

  it('rejects a changed payload for the same event ID', async () => {
    const store = createMemoryIntakeStore();
    const service = createIntakeService(store);
    await service.receive(orderReceived());
    const changed = orderReceived();
    (changed.data as Record<string, unknown>).customerType = 'B2C';
    await expect(service.receive(changed)).rejects.toMatchObject({ status: 409, code: 'EVENT_CONFLICT' });
    expect(store.events).toHaveLength(1);
  });

  it('rejects a second init event for the same order', async () => {
    const store = createMemoryIntakeStore();
    const service = createIntakeService(store);
    await service.receive(orderReceived());
    const otherEvent = orderReceived({ eventId: 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee' });
    await expect(service.receive(otherEvent)).rejects.toMatchObject({ status: 409, code: 'ORDER_ALREADY_RECEIVED' });
    expect(store.events).toHaveLength(1);
  });
});
