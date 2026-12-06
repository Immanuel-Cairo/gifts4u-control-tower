import type { CapacityException, PrismaClient } from '../generated/prisma/client.js';

export class ExceptionConflict extends Error {}
export class PlanningNotFound extends Error {}

export interface ExceptionInput {
  eventId: string;
  date: string;
  version: number;
  owner: string;
  nextAction: string;
}

export interface ControlTowerTarget { url: string; token: string }

export function presentException(exception: CapacityException) {
  return {
    exceptionId: exception.id, date: exception.date, planVersion: exception.planVersion,
    planned: exception.planned, available: exception.available, shortage: exception.shortage,
    owner: exception.owner, nextAction: exception.nextAction, createdAt: exception.createdAt.toISOString(),
    syncStatus: exception.deliveredAt ? 'CONFIRMED' : 'PENDING',
  };
}

function exactMatch(exception: CapacityException, input: ExceptionInput) {
  return exception.date === input.date && exception.planVersion === input.version
    && exception.owner === input.owner && exception.nextAction === input.nextAction;
}

export class CapacityExceptionService {
  constructor(private readonly prisma: PrismaClient, private readonly target?: ControlTowerTarget) {}

  async list(date: string) {
    return (await this.prisma.capacityException.findMany({ where: { date }, orderBy: { createdAt: 'asc' } })).map(presentException);
  }

  async record(input: ExceptionInput, actorId: string) {
    try {
      const result = await this.prisma.$transaction(async (tx) => {
        const duplicate = await tx.capacityException.findUnique({ where: { id: input.eventId } })
          ?? await tx.capacityException.findUnique({ where: { date_planVersion: { date: input.date, planVersion: input.version } } });
        if (duplicate) {
          if (!exactMatch(duplicate, input)) throw new ExceptionConflict('Different exception already exists');
          return { exception: duplicate, duplicate: true };
        }
        const plan = await tx.capacityPlan.findUnique({ where: { date: input.date } });
        if (!plan) throw new PlanningNotFound('No planning exists');
        if (plan.version !== input.version || plan.planned <= plan.available) throw new ExceptionConflict('Planning changed or no shortage');
        const createdAt = new Date();
        const shortage = plan.planned - plan.available;
        const payload = JSON.stringify({
          eventId: input.eventId, source: 'dhl', type: 'exception.raised',
          aggregateType: 'exception', aggregateId: input.eventId, occurredAt: createdAt.toISOString(),
          data: {
            exceptionId: input.eventId,
            cause: `Capaciteitstekort op ${plan.date}: ${plan.planned} geplande zendingen, ${plan.available} plekken, tekort ${shortage}.`,
            owner: input.owner, nextAction: input.nextAction, urgency: 'high', affectedOrderIds: [], state: 'open',
          },
        });
        const exception = await tx.capacityException.create({ data: {
          id: input.eventId, date: plan.date, planVersion: plan.version,
          planned: plan.planned, available: plan.available, shortage,
          owner: input.owner, nextAction: input.nextAction, createdById: actorId, createdAt, payload,
        } });
        return { exception, duplicate: false };
      });
      // Commit the exception before attempting network delivery.
      await this.deliver(result.exception.id);
      const exception = await this.prisma.capacityException.findUniqueOrThrow({ where: { id: result.exception.id } });
      return { data: presentException(exception), duplicate: result.duplicate };
    } catch (error) {
      if (error && typeof error === 'object' && 'code' in error && error.code === 'P2002') {
        // A concurrent request won the unique constraint; re-read the durable outcome.
        const duplicate = await this.prisma.capacityException.findUnique({ where: { id: input.eventId } })
          ?? await this.prisma.capacityException.findUnique({ where: { date_planVersion: { date: input.date, planVersion: input.version } } });
        if (duplicate && exactMatch(duplicate, input)) return { data: presentException(duplicate), duplicate: true };
        throw new ExceptionConflict('Different exception already exists');
      }
      throw error;
    }
  }

  async deliver(id: string) {
    const exception = await this.prisma.capacityException.findUnique({ where: { id } });
    if (!exception || exception.deliveredAt || !this.target) return;
    try {
      const response = await fetch(this.target.url, {
        method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${this.target.token}` },
        // Leave time for the local response before the gateway's five-second timeout.
        body: exception.payload, signal: AbortSignal.timeout(3000),
      });
      if (!response.ok) throw new Error('Control Tower did not accept the event');
      const ack = await response.json() as { id?: string; duplicate?: boolean };
      if (ack.id !== id || typeof ack.duplicate !== 'boolean') throw new Error('Control Tower acknowledgement does not match');
      await this.prisma.capacityException.updateMany({ where: { id, deliveredAt: null }, data: {
        deliveredAt: new Date(), lastError: null, attempts: { increment: 1 },
      } });
    } catch {
      // Do not turn a delivery failure into a lost local registration or a false acknowledgement.
      await this.prisma.capacityException.updateMany({ where: { id, deliveredAt: null }, data: {
        lastError: 'Control Tower confirmation unavailable', attempts: { increment: 1 },
      } });
    }
  }

  async retry(id: string) {
    await this.deliver(id);
    const exception = await this.prisma.capacityException.findUnique({ where: { id } });
    return exception ? presentException(exception) : null;
  }

  async flushPending() {
    if (!this.target) return;
    const pending = await this.prisma.capacityException.findMany({ where: { deliveredAt: null }, orderBy: { createdAt: 'asc' }, take: 25 });
    for (const exception of pending) await this.deliver(exception.id);
  }
}
