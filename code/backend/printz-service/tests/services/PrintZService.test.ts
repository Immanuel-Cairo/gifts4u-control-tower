import { describe, it, expect, vi } from 'vitest';

vi.mock('../../src/lib/prisma.js', () => ({
  prisma: {
    printJob: {
      findMany: vi.fn().mockResolvedValue([]),
      findUnique: vi.fn(),
      create: vi.fn(),
    },
  },
}));

import { prisma } from '../../src/lib/prisma.js';
import { PrintZService } from '../../src/services/PrintZService.js';

const input = {
  orderId: 'WEB-20261213-0001',
  itemId: 'WEB-20261213-0001-1',
  sku: '02 M W',
  designUrl: 'https://demo.gifts4u.local/designs/foto.png',
};

describe('PrintZService', () => {
  it('getPrintJobs returns an array', async () => {
    const service = new PrintZService();

    const printJobs = await service.getPrintJobs();

    expect(Array.isArray(printJobs)).toBe(true);
  });

  it('createPrintJob stores the request with a RECEIVED status', async () => {
    vi.mocked(prisma.printJob.findUnique).mockResolvedValue(null);
    vi.mocked(prisma.printJob.create).mockResolvedValue({
      id: 'job-1',
      ...input,
      status: 'RECEIVED',
    } as never);

    const service = new PrintZService();
    const printJob = await service.createPrintJob(input);

    expect(printJob).toMatchObject({ id: 'job-1', ...input, status: 'RECEIVED' });
    expect(prisma.printJob.create).toHaveBeenCalledWith({
      data: {
        ...input,
        statusHistory: {
          create: [{ status: 'RECEIVED', changedById: 'webshop-service' }],
        },
      },
      include: { statusHistory: { orderBy: { changedAt: 'asc' } } },
    });
  });

  it('createPrintJob returns the existing job for the same itemId', async () => {
    const existing = { id: 'job-1', ...input, status: 'RECEIVED' };
    vi.mocked(prisma.printJob.findUnique).mockResolvedValue(existing as never);

    const service = new PrintZService();
    const printJob = await service.createPrintJob(input);

    expect(printJob).toBe(existing);
    expect(prisma.printJob.create).not.toHaveBeenCalled();
  });
});
