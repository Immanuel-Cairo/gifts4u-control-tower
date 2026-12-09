import type { IncomingMessage } from 'node:http';
import type { DatabaseSync } from 'node:sqlite';
import { timingSafeEqual } from 'node:crypto';
import jwt from 'jsonwebtoken';
import {
  canonical,
  fail,
  HttpError,
  shape,
  timestamp,
  uuid,
  text,
} from './validation.js';

export function partnerIdentity(
  req: IncomingMessage,
  keys: Record<string, string>,
) {
  const configured = Object.entries(keys).filter(
    ([, key]) => typeof key === 'string' && key.length >= 24,
  );
  if (!configured.length)
    throw new HttpError(
      503,
      'NOT_CONFIGURED',
      'Partnerontvangst is nog niet geconfigureerd.',
    );
  const supplied = req.headers.authorization?.replace(/^Bearer /, '') ?? '';
  const identities = configured.filter(
    ([, key]) =>
      Buffer.byteLength(supplied) === Buffer.byteLength(key) &&
      timingSafeEqual(Buffer.from(supplied), Buffer.from(key)),
  );
  if (identities.length !== 1)
    throw new HttpError(
      401,
      'PARTNER_AUTH',
      'Ongeldige of niet-unieke partneridentiteit.',
    );
  return identities[0][0];
}

export function requireAdministrator(req: IncomingMessage, secret?: string) {
  if (!secret)
    throw new HttpError(
      503,
      'NOT_CONFIGURED',
      'Beheerderstoegang is nog niet geconfigureerd.',
    );
  const cookie = req.headers.cookie
    ?.split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith('token='))
    ?.slice(6);
  const token = req.headers.authorization?.startsWith('Bearer ')
    ? req.headers.authorization.slice(7)
    : cookie;
  let claims;
  try {
    claims = jwt.verify(token ?? '', secret, { algorithms: ['HS256'] });
    if (
      typeof claims === 'string' ||
      !claims.sub ||
      typeof claims.exp !== 'number'
    )
      throw new Error('Invalid claims');
  } catch {
    throw new HttpError(
      401,
      'UNAUTHORIZED',
      'Meld je aan met een geldige beheerderssessie.',
    );
  }
  if (claims.role !== 'ADMIN')
    throw new HttpError(
      403,
      'FORBIDDEN',
      'Je account heeft geen toegang tot Control Tower-uitzonderingen.',
    );
}

export function exceptionEvent(
  input: unknown,
  identity: string,
): ExceptionEvent {
  shape(
    input,
    [
      'eventId',
      'source',
      'type',
      'aggregateType',
      'aggregateId',
      'occurredAt',
      'data',
    ],
    'Partner-event',
  );
  if (input.source !== identity)
    throw new HttpError(
      403,
      'SOURCE_MISMATCH',
      'De bron past niet bij de partneridentiteit.',
    );
  if (
    !['dhl', 'printz'].includes(identity) ||
    input.type !== 'exception.raised' ||
    input.aggregateType !== 'exception'
  )
    fail('Alleen exception.raised van DHL of Printz wordt hier ondersteund.');
  uuid(input.eventId, 'eventId');
  uuid(input.aggregateId, 'aggregateId');
  timestamp(input.occurredAt);
  const d = input.data;
  shape(
    d,
    [
      'exceptionId',
      'cause',
      'owner',
      'nextAction',
      'urgency',
      'affectedOrderIds',
      'state',
    ],
    'Uitzondering',
  );
  uuid(d.exceptionId, 'exceptionId');
  if (d.exceptionId !== input.aggregateId)
    fail('aggregateId moet overeenkomen met exceptionId.');
  text(d.cause, 'cause', 2000);
  text(d.owner, 'owner', 200);
  text(d.nextAction, 'nextAction', 1000);
  if (
    !['low', 'medium', 'high'].includes(String(d.urgency)) ||
    d.state !== 'open'
  )
    fail('Gebruik een geldige urgentie en state open.');
  if (
    !Array.isArray(d.affectedOrderIds) ||
    d.affectedOrderIds.length > 100 ||
    new Set(d.affectedOrderIds).size !== d.affectedOrderIds.length
  )
    fail('Gebruik maximaal 100 unieke order-ID’s.');
  for (const id of d.affectedOrderIds) text(id, 'orderId', 200);
  return input as unknown as ExceptionEvent;
}

export function createExceptionStore(db: DatabaseSync, clock: () => string) {
  db.exec(`CREATE TABLE IF NOT EXISTS partner_events (
    source TEXT NOT NULL, event_id TEXT NOT NULL, payload TEXT NOT NULL, received_at TEXT NOT NULL,
    PRIMARY KEY(source,event_id));
    CREATE TABLE IF NOT EXISTS exception_views (
    source TEXT NOT NULL, exception_id TEXT NOT NULL, view_json TEXT NOT NULL,
    PRIMARY KEY(source,exception_id));`);
  return {
    receive(input: unknown, identity: string) {
      const e = exceptionEvent(input, identity),
        payload = canonical(e);
      db.exec('BEGIN IMMEDIATE');
      try {
        const existing = db
          .prepare(
            'SELECT payload FROM partner_events WHERE source=? AND event_id=?',
          )
          .get(e.source, e.eventId);
        if (existing) {
          if (existing.payload !== payload)
            throw new HttpError(
              409,
              'EVENT_CONFLICT',
              'Deze event-ID heeft al andere inhoud.',
            );
          db.exec('COMMIT');
          return { id: e.eventId, duplicate: true };
        }
        if (
          db
            .prepare(
              'SELECT exception_id FROM exception_views WHERE source=? AND exception_id=?',
            )
            .get(e.source, e.data.exceptionId)
        )
          throw new HttpError(
            409,
            'EXCEPTION_CONFLICT',
            'Deze uitzondering heeft al een ander registratie-event.',
          );
        for (const orderId of e.data.affectedOrderIds) {
          if (
            !db
              .prepare('SELECT order_id FROM order_views WHERE order_id=?')
              .get(orderId)
          )
            throw new HttpError(
              404,
              'UNKNOWN_ORDER',
              'Een gekoppelde order is nog niet bekend; probeer opnieuw na ontvangst van de order.',
            );
        }
        const receivedAt = clock();
        const view = {
          ...e.data,
          eventId: e.eventId,
          source: e.source,
          occurredAt: e.occurredAt,
          receivedAt,
        };
        db.prepare('INSERT INTO partner_events VALUES (?,?,?,?)').run(
          e.source,
          e.eventId,
          payload,
          receivedAt,
        );
        db.prepare('INSERT INTO exception_views VALUES (?,?,?)').run(
          e.source,
          e.data.exceptionId,
          JSON.stringify(view),
        );
        // Confirm only after both records commit. Confirmed order views are never rewritten here.
        db.exec('COMMIT');
        return { id: e.eventId, duplicate: false };
      } catch (error) {
        db.exec('ROLLBACK');
        throw error;
      }
    },
    list() {
      return db
        .prepare('SELECT view_json FROM exception_views ORDER BY rowid DESC')
        .all()
        .map((row) => JSON.parse(String(row.view_json)));
    },
  };
}

interface ExceptionEvent {
  eventId: string;
  source: 'dhl' | 'printz';
  type: 'exception.raised';
  aggregateType: 'exception';
  aggregateId: string;
  occurredAt: string;
  data: {
    exceptionId: string;
    cause: string;
    owner: string;
    nextAction: string;
    urgency: 'low' | 'medium' | 'high';
    affectedOrderIds: string[];
    state: 'open';
  };
}
