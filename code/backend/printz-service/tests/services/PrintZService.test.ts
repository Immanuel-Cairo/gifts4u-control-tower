import { describe, it, expect, vi } from 'vitest';

vi.mock('../../src/lib/prisma.js', () => ({
  prisma: {
    printJob: {
      findMany: vi.fn().mockResolvedValue([]),
    },
  },
}));

import { PrintZService } from '../../src/services/PrintZService.js';

describe('PrintZService', () => {
  it('getPrintJobs returns an array', async () => {
    const service = new PrintZService();

    const printJobs = await service.getPrintJobs();

    expect(Array.isArray(printJobs)).toBe(true);
  });
});
