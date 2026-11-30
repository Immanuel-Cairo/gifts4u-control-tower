import { describe, it, expect, vi } from 'vitest';
import { prisma } from '../../src/lib/prisma.js';
import { PrintZService } from '../../src/services/PrintZService.js';

vi.mock('../../src/lib/prisma.js', () => ({
  prisma: {
    printJob: {
      findMany: vi.fn().mockResolvedValue([
        {
          id: 'job-1',
          orderId: 'order-1001',
          itemId: 'item-1001-1',
          sku: 'MUG-WHITE-330',
          status: 'RECEIVED',
          receivedAt: new Date('2026-11-17T09:00:00Z'),
        },
      ]),
    },
  },
}));

describe('PrintZService', () => {
  it('maps stored print jobs for the dashboard', async () => {
    const service = new PrintZService();
    const jobs = await service.getAllOrders();
    expect(jobs).toHaveLength(1);
    expect(jobs[0]).toMatchObject({ orderId: 'order-1001', status: 'RECEIVED' });
    expect(prisma.printJob.findMany).toHaveBeenCalled();
  });
});
