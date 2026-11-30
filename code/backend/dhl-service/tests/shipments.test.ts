import { describe, expect, it, vi } from 'vitest';

vi.mock('../src/services/shipments.js', () => ({
  listShipments: vi.fn().mockResolvedValue([
    {
      id: 'shipment-1',
      orderReference: 'order-1002',
      phase: 'IN_TRANSIT',
      estimatedDeliveryAt: '2099-12-18T12:00:00.000Z',
    },
  ]),
}));

const { app } = await import('../src/app.js');

describe('DHL shipment API', () => {
  it('lists shipments from the existing model', async () => {
    const server = app.listen(0, '127.0.0.1');
    await new Promise<void>((resolve) => server.once('listening', resolve));
    const address = server.address();
    const port = typeof address === 'object' && address ? address.port : 0;
    const response = await fetch(`http://127.0.0.1:${port}/dhl/shipments`);
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ meta: { count: 1 }, data: [{ orderReference: 'order-1002' }] });
    await new Promise<void>((resolve) => server.close(() => resolve()));
  });
});
