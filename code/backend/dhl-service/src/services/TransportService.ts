import type { PrismaClient, Transport } from '../generated/prisma/client.js';

type OrderLine = Pick<Transport, 'orderId' | 'itemId' | 'sku'> & { quantity?: number };
type PrintJob = OrderLine & { status: string };
type Lot = { shipmentReference: string; lines: { id: string; sku: string; quantity?: number }[] };

async function readSource<T>(url: string): Promise<T[]> {
  const response = await fetch(url, { signal: AbortSignal.timeout(3500) });
  if (!response.ok) throw new Error('Bron niet beschikbaar');
  const { data } = (await response.json()) as { data: unknown };
  if (!Array.isArray(data)) throw new Error('Geen lijst ontvangen');
  return data;
}

export class TransportService {
  constructor(private readonly db: PrismaClient) {}

  // Ook bij opnieuw ophalen of na uitval blijven bestaande nummers en historie intact.
  async register({ orderId, itemId, sku, quantity = 1 }: OrderLine, leg: string) {
    if (![orderId, itemId, sku].every((value) => typeof value === 'string' && value.trim())) {
      throw new Error('Onvolledige orderregel');
    }
    const row = await this.db.transport.upsert({
      where: { orderId_itemId_leg: { orderId, itemId, leg } },
      create: { orderId, itemId, sku, leg, quantity },
      update: {},
    });
    if (row.sku !== sku) throw new Error('Afwijkende SKU voor bestaande regel');
    // Oude importregels hadden nog geen aantal. Alleen de bron mag dit vóór ontvangst aanvullen.
    if (leg === 'IMPORT' && row.quantity !== quantity && row.status !== 'DELIVERED') {
      await this.db.transport.updateMany({
        where: { id: row.id, version: row.version },
        data: { quantity },
      });
    }
    return row;
  }

  async syncPrints(jobs: PrintJob[]) {
    for (const job of jobs) {
      if (job.status === 'READY_TO_SHIP') await this.register(job, 'CUSTOMER');
    }
  }

  async syncImports(lots: Lot[]) {
    for (const lot of lots) {
      for (const line of lot.lines) {
        await this.register(
          { orderId: lot.shipmentReference, itemId: line.id, sku: line.sku, quantity: line.quantity },
          'IMPORT',
        );
      }
    }
  }

  async reconcile() {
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
    const unavailable = await this.reconcile();
    const rows = await this.db.transport.findMany({
      orderBy: { id: 'desc' },
      include: { history: { orderBy: { id: 'asc' } } },
    });
    const data = rows.map((row) => ({
      ...row,
      trackingNumber: 'JJD' + String(row.id).padStart(15, '0'),
    }));
    return { data, meta: { count: data.length, unavailable } };
  }

  // De ontvanger verwerkt dezelfde regel maximaal eenmaal, ook als het antwoord wegvalt.
  async sendReceipt(row: Transport) {
    const target = row.leg === 'IMPORT'
      ? process.env.WAREHOUSE_SERVICE_URL || 'http://localhost:4004'
      : process.env.PRINTZ_SERVICE_URL || 'http://localhost:4000';
    const { orderId, itemId, sku, quantity } = row;
    const response = await fetch(target + '/internal/receipts', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(process.env.HANDOVER_TOKEN ? { Authorization: 'Bearer ' + process.env.HANDOVER_TOKEN } : {}),
      },
      body: JSON.stringify({ orderId, itemId, sku, quantity }),
      signal: AbortSignal.timeout(3000),
    }).catch(() => null);
    if (response?.ok) {
      await this.db.transport.updateMany({
        where: { id: row.id, version: row.version },
        data: { pendingReceipt: false },
      });
    }
  }

  async retryReceipts() {
    const pending = await this.db.transport.findMany({ where: { pendingReceipt: true } });
    for (const row of pending) {
      const current = await this.db.transport.findUnique({ where: { id: row.id } });
      if (current?.pendingReceipt && current.version === row.version) await this.sendReceipt(current);
    }
  }

  async change(id: number, version: number, status: string, changedBy: string) {
    const row = await this.db.transport.findUnique({ where: { id } });
    if (!row) return 404;
    if (row.version !== version) return 409;
    const failed = status === 'FAILED';
    if (failed ? row.failed : !row.failed && row.status === status) return 409;

    // De versieclaim en de historieregel vormen één transactie, ook bij dubbelklikken.
    const pendingReceipt = status === 'DELIVERED' && row.leg !== 'CUSTOMER';
    const code = await this.db.$transaction(async (tx) => {
      const result = await tx.transport.updateMany({
        where: { id, version },
        data: { pendingReceipt, status: failed ? row.status : status, failed, version: { increment: 1 } },
      });
      if (!result.count) return 409;
      await tx.transportChange.create({ data: { transportId: id, changedBy, status } });
      return 200;
    });
    if (code === 200 && pendingReceipt) await this.sendReceipt({ ...row, version: version + 1 });
    return code;
  }
}
