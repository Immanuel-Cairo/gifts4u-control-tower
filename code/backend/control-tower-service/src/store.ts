import { DatabaseSync } from 'node:sqlite';
import { orderEvent, canonical, HttpError } from './validation.js';
import { createExceptionStore } from './partner-exceptions.js';

export function createStore(
  database = ':memory:',
  clock = () => new Date().toISOString(),
) {
  const db = new DatabaseSync(database, { timeout: 5000 });
  db.exec(`PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON;
    CREATE TABLE IF NOT EXISTS received_events (source TEXT NOT NULL,event_id TEXT NOT NULL,order_id TEXT NOT NULL UNIQUE,payload TEXT NOT NULL,received_at TEXT NOT NULL,PRIMARY KEY(source,event_id));
    CREATE TABLE IF NOT EXISTS order_views (order_id TEXT PRIMARY KEY,view_json TEXT NOT NULL);`);
  const exceptions = createExceptionStore(db, clock);
  function receive(input: unknown) {
    const e = orderEvent(input),
      payload = canonical(e);
    db.exec('BEGIN IMMEDIATE');
    try {
      const existing = db
        .prepare(
          'SELECT payload FROM received_events WHERE source=? AND event_id=?',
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
        return { eventId: e.eventId, orderId: e.orderId, duplicate: true };
      }
      if (
        db
          .prepare('SELECT order_id FROM order_views WHERE order_id=?')
          .get(e.orderId)
      )
        throw new HttpError(
          409,
          'ORDER_CONFLICT',
          'Deze order heeft al een ander initialisatie-event.',
        );
      const receivedAt = clock();
      const view = {
        orderId: e.orderId,
        status: 'Order Received',
        source: e.source,
        occurredAt: e.occurredAt,
        receivedAt,
        data: e.data,
        eta: null,
        exceptions: [],
      };
      db.prepare('INSERT INTO received_events VALUES (?,?,?,?,?)').run(
        e.source,
        e.eventId,
        e.orderId,
        payload,
        receivedAt,
      );
      db.prepare('INSERT INTO order_views VALUES (?,?)').run(
        e.orderId,
        JSON.stringify(view),
      );
      db.exec('COMMIT');
      return { eventId: e.eventId, orderId: e.orderId, duplicate: false };
    } catch (e) {
      db.exec('ROLLBACK');
      throw e;
    }
  }
  return {
    db,
    receive,
    exceptions,
    orders: () =>
      db
        .prepare('SELECT view_json FROM order_views ORDER BY rowid DESC')
        .all()
        .map((row) => JSON.parse(String(row.view_json))),
  };
}
