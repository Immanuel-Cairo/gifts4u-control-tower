import type { PrismaClient, Transport } from '../generated/prisma/client.js';

type OrderLine = Pick<Transport, 'orderId' | 'itemId' | 'sku'>;
type PrintJob = OrderLine & { status: string };
type Lot = { shipmentReference: string; lines: { id: string; sku: string }[] };

async function readSource<T>(url: string): Promise<T[]> {
  const response = await fetch(url, { signal: AbortSignal.timeout(3500) });
  if (!response.ok) throw new Error('Bron niet beschikbaar');
  const { data } = (await response.json()) as { data: unknown };
  if (!Array.isArray(data)) throw new Error('Geen lijst ontvangen');
  return data;
}

// Terugzetten naar Aangemeld maakt de eerdere ophaalbevestiging ongeldig.
function pickupConfirmed(history: { status: string }[]) {
  const last = [...history].reverse().find(
    ({ status }) => status === 'RECEIVED' || status === 'PLANNED',
  );
  return last?.status === 'RECEIVED';
}

export class TransportService {
  constructor(private readonly db: PrismaClient) {}

  // Ook bij opnieuw ophalen of na uitval blijven bestaande nummers en historie intact.
  private async register({ orderId, itemId, sku }: OrderLine, leg: string) {
    if (![orderId, itemId, sku].every((value) => typeof value === 'string' && value.trim())) {
      throw new Error('Onvolledige orderregel');
    }
    return this.db.transport.upsert({
      where: { orderId_itemId_leg: { orderId, itemId, leg } },
      create: { orderId, itemId, sku, leg },
      update: {},
    });
  }

  async syncPrints(jobs: PrintJob[]) {
    for (const job of jobs) {
      const inbound = await this.register(job, 'PRINTZ');
      if (job.status === 'READY_TO_SHIP' && inbound.status === 'DELIVERED' && !inbound.failed) {
        await this.register(job, 'CUSTOMER');
      }
    }
  }

  async syncImports(lots: Lot[]) {
    for (const lot of lots) {
      for (const line of lot.lines) {
        await this.register(
          { orderId: lot.shipmentReference, itemId: line.id, sku: line.sku },
          'IMPORT',
        );
      }
    }
  }

  async synchronize() {
    const printz = process.env.PRINTZ_SERVICE_URL || 'http://localhost:4000';
    const hongkong = process.env.HONGKONG_SERVICE_URL || 'http://localhost:4006';
    const sources = await Promise.allSettled([
      readSource<PrintJob>(printz + '/printz?view=transport').then((jobs) => this.syncPrints(jobs)),
      readSource<Lot>(hongkong + '/import/shipments').then((lots) => this.syncImports(lots)),
    ]);
    return ['Printz', 'Import'].filter(
      (_, index) => sources[index].status === 'rejected',
    );
  }

  async overview() {
    const unavailable = await this.synchronize();
    const rows = await this.db.transport.findMany({
      orderBy: { id: 'desc' },
      include: { history: { orderBy: { id: 'asc' } } },
    });
    const data = rows.map((row) => ({
      ...row,
      pickupConfirmed: pickupConfirmed(row.history),
      history: row.history.map((event) => ({ ...event, source: 'DHL' })),
      trackingNumber: 'JJD' + String(row.id).padStart(15, '0'),
    }));
    return { data, meta: { count: data.length, unavailable } };
  }

  async change(id: number, version: number, status: string, changedBy: string) {
    const row = await this.db.transport.findUnique({
      where: { id },
      include: { history: { orderBy: { id: 'asc' }, select: { status: true } } },
    });
    if (!row) return 404;
    if (row.version !== version) return 409;
    if (status === 'SENT' && !pickupConfirmed(row.history)) return 422;
    const failed = status === 'FAILED';
    if (failed ? row.failed : !row.failed && row.status === status) return 409;

    // De versieclaim en de historieregel vormen één transactie, ook bij dubbelklikken.
    return this.db.$transaction(async (tx) => {
      const result = await tx.transport.updateMany({
        where: { id, version },
        data: { status: failed ? row.status : status, failed, version: { increment: 1 } },
      });
      if (!result.count) return 409;
      await tx.transportChange.create({ data: { transportId: id, changedBy, status } });
      return 200;
    });
  }
}
