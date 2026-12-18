import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('../../src/lib/prisma.js', () => ({
  prisma: {
    order: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
    },
  },
}));

import { prisma } from '../../src/lib/prisma.js';
import { WebshopService } from '../../src/services/WebshopService.js';

const mockedPrisma = prisma as unknown as {
  order: { findMany: ReturnType<typeof vi.fn>; findUnique: ReturnType<typeof vi.fn>; create: ReturnType<typeof vi.fn> };
};

describe('WebshopService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('getAllOrders returns stored orders', async () => {
    mockedPrisma.order.findMany.mockResolvedValue([
      {
        orderNumber: 'WEB-1',
        expectedDeliveryDate: new Date('2026-12-20T12:00:00Z'),
        status: 'RECEIVED',
        receivedAt: new Date('2026-12-17T10:00:00Z'),
        lines: [{ id: 'l1', sku: '02 M W', quantity: 2, photoName: 'foto.png', text: 'Hoi', printJobId: 'pj1', lineStatus: 'PRINT_REQUESTED' }],
        statusHistory: [],
      },
    ]);

    const service = new WebshopService();
    const orders = await service.getAllOrders();

    expect(orders).toHaveLength(1);
    expect(orders[0].orderNumber).toBe('WEB-1');
    expect(orders[0].lines[0].sku).toBe('02 M W');
  });

  it('createOrder stores a new order with lines', async () => {
    mockedPrisma.order.findUnique.mockResolvedValue(null);
    mockedPrisma.order.create.mockResolvedValue({
      orderNumber: 'WEB-2',
      expectedDeliveryDate: new Date('2026-12-20T12:00:00Z'),
      status: 'RECEIVED',
      receivedAt: new Date('2026-12-17T10:00:00Z'),
      lines: [{ id: 'l1', sku: '05 M W', quantity: 1, photoName: null, text: 'Tekst', printJobId: null, lineStatus: 'OUT_OF_STOCK' }],
      statusHistory: [],
    });

    const service = new WebshopService();
    const result = await service.createOrder({
      orderNumber: 'WEB-2',
      expectedDeliveryDate: '2026-12-20',
      lines: [{ sku: '05 M W', quantity: 1, text: 'Tekst', lineStatus: 'OUT_OF_STOCK' }],
    });

    expect(result.created).toBe(true);
    expect(result.order.orderNumber).toBe('WEB-2');
    expect(mockedPrisma.order.create).toHaveBeenCalledOnce();
  });

  it('createOrder is idempotent for same orderNumber', async () => {
    mockedPrisma.order.findUnique.mockResolvedValue({
      orderNumber: 'WEB-2',
      expectedDeliveryDate: new Date('2026-12-20T12:00:00Z'),
      status: 'RECEIVED',
      receivedAt: new Date('2026-12-17T10:00:00Z'),
      lines: [],
      statusHistory: [],
    });

    const service = new WebshopService();
    const result = await service.createOrder({
      orderNumber: 'WEB-2',
      expectedDeliveryDate: '2026-12-20',
      lines: [{ sku: '05 M W', quantity: 1 }],
    });

    expect(result.created).toBe(false);
    expect(mockedPrisma.order.create).not.toHaveBeenCalled();
  });

  it('getOrderByNumber returns null for unknown order', async () => {
    mockedPrisma.order.findUnique.mockResolvedValue(null);
    const service = new WebshopService();
    const order = await service.getOrderByNumber('NOPE');
    expect(order).toBeNull();
  });
});
