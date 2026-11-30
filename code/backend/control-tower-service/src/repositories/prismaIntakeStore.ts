import type { ControlTowerDb } from '../lib/prisma.js';
import type { IntakeStore } from '../services/orderIntake.js';

export function createPrismaIntakeStore(db: ControlTowerDb): IntakeStore {
  return {
    transaction(work) {
      return db.$transaction((tx) =>
        work({
          findPayloadByIdentity: async (source, eventId) =>
            (await tx.receivedEvent.findUnique({ where: { source_eventId: { source, eventId } } }))?.payload ?? null,
          hasOrder: async (orderId) =>
            Boolean(await tx.receivedEvent.findUnique({ where: { orderId } })),
          insertEvent: async (event) => {
            await tx.receivedEvent.create({ data: event });
          },
          insertOrderView: async (orderId, view) => {
            await tx.orderView.create({
              data: { orderId, viewJson: JSON.stringify(view), updatedAt: new Date() },
            });
          },
        }),
      );
    },
  };
}
