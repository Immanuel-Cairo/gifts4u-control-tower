import type { CapacityPlan, PrismaClient } from '../generated/prisma/client.js';

export function isPlanningDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

export function presentCapacity(plan: CapacityPlan) {
  return { date: plan.date, planned: plan.planned, available: plan.available,
    shortage: Math.max(0, plan.planned - plan.available), version: plan.version,
    updatedAt: plan.updatedAt.toISOString() };
}

export class CapacityConflict extends Error {}

export class CapacityService {
  constructor(private readonly prisma: PrismaClient) {}

  async findByDate(date: string) {
    const plan = await this.prisma.capacityPlan.findUnique({ where: { date } });
    return plan ? presentCapacity(plan) : null;
  }

  async save(date: string, planned: number, available: number, version: number, actorId: string) {
    try {
      return await this.prisma.$transaction(async (tx) => {
        if (version === 0) {
          return presentCapacity(await tx.capacityPlan.create({ data: { date, planned, available, updatedById: actorId } }));
        }
        const updated = await tx.capacityPlan.updateMany({
          where: { date, version },
          data: { planned, available, updatedById: actorId, version: { increment: 1 } },
        });
        if (updated.count !== 1) throw new CapacityConflict('Planning was changed; reload before saving');
        return presentCapacity(await tx.capacityPlan.findUniqueOrThrow({ where: { date } }));
      });
    } catch (error) {
      if (error && typeof error === 'object' && 'code' in error && error.code === 'P2002') {
        throw new CapacityConflict('Planning already exists; reload before saving');
      }
      throw error;
    }
  }
}
