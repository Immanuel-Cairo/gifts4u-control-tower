import { describe, it, expect, vi } from 'vitest';

vi.mock('../../src/lib/prisma.js', () => ({
  prisma: {
    blankProduct: {
      findMany: vi.fn().mockResolvedValue([]),
      findUnique: vi.fn(),
    },
  },
}));

import { prisma } from '../../src/lib/prisma.js';
import { WarehouseService } from '../../src/services/WarehouseService.js';

describe('WarehouseService', () => {
  it('getBlankProducts returns an array', async () => {
    const service = new WarehouseService();

    const blankProducts = await service.getBlankProducts();

    expect(Array.isArray(blankProducts)).toBe(true);
  });

  it('getStockBySku returns null for an unknown SKU', async () => {
    vi.mocked(prisma.blankProduct.findUnique).mockResolvedValue(null);

    const service = new WarehouseService();
    const stock = await service.getStockBySku('99 X X');

    expect(stock).toBeNull();
  });

  it('getStockBySku marks a SKU with stock as available', async () => {
    vi.mocked(prisma.blankProduct.findUnique).mockResolvedValue({
      sku: '02 M W',
      stockQuantity: 25,
      status: 'AVAILABLE',
    } as never);

    const service = new WarehouseService();
    const stock = await service.getStockBySku('02 M W');

    expect(stock).toEqual({
      sku: '02 M W',
      stockQuantity: 25,
      status: 'AVAILABLE',
      available: true,
    });
  });

  it('getStockBySku marks an empty SKU as unavailable', async () => {
    vi.mocked(prisma.blankProduct.findUnique).mockResolvedValue({
      sku: '05 M W',
      stockQuantity: 0,
      status: 'OUT_OF_STOCK',
    } as never);

    const service = new WarehouseService();
    const stock = await service.getStockBySku('05 M W');

    expect(stock?.available).toBe(false);
  });
});
