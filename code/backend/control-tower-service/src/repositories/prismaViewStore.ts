import type { ControlTowerDb } from '../lib/prisma.js';
import type { OrderView } from '../services/orderProjection.js';
import type { ViewStore } from '../services/orderQueries.js';

export function createPrismaViewStore(db: ControlTowerDb): ViewStore {
  return {
    async list() {
      const rows = await db.orderView.findMany({ orderBy: { updatedAt: 'desc' } });
      return rows.map((row) => JSON.parse(row.viewJson) as OrderView);
    },
    async find(orderId: string) {
      const row = await db.orderView.findUnique({ where: { orderId } });
      return row ? (JSON.parse(row.viewJson) as OrderView) : null;
    },
  };
}
