import { describe, it, expect, vi } from 'vitest';

vi.mock('../../src/lib/prisma.js', () => ({
  prisma: {
    blankProduct: {
      findMany: vi.fn().mockResolvedValue([]),
    },
  },
}));

import { WarehouseService } from '../../src/services/WarehouseService.js';

describe('PrintZService', () => {
  it('getPrintJobs returns an array', async () => {
    const service = new WarehouseService();

    const blankProducts = await service.getAllBlankProducts();

    expect(Array.isArray(blankProducts)).toBe(true);
  });
});
