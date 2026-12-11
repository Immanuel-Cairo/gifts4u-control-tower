export class HttpError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
  ) {
    super(message);
  }
}

export function fail(message: string): never {
  throw new HttpError(422, 'VALIDATION', message);
}

export function shape(
  value: unknown,
  keys: string[],
  name: string,
): asserts value is Record<string, unknown> {
  if (
    !value ||
    typeof value !== 'object' ||
    Array.isArray(value) ||
    Object.keys(value).length !== keys.length ||
    keys.some((key) => !Object.hasOwn(value, key))
  ) {
    fail(`${name}: ontbrekende of onbekende velden.`);
  }
}

export function text(
  value: unknown,
  name: string,
  max = 100,
): asserts value is string {
  if (typeof value !== 'string' || !value.trim() || value.length > max) {
    fail(`${name}: geldige tekst vereist (maximaal ${max} tekens).`);
  }
}

export function uuid(value: unknown, name: string): asserts value is string {
  if (
    typeof value !== 'string' ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      value,
    )
  ) {
    fail(`${name}: UUID vereist.`);
  }
}

export function date(value: unknown): asserts value is string {
  if (
    typeof value !== 'string' ||
    !/^\d{4}-\d{2}-\d{2}$/.test(value) ||
    !Number.isFinite(Date.parse(value + 'T00:00:00Z')) ||
    new Date(value + 'T00:00:00Z').toISOString().slice(0, 10) !== value
  ) {
    fail('promisedDeliveryDate: geldige kalenderdatum vereist.');
  }
}

export function timestamp(value: unknown): asserts value is string {
  if (
    typeof value !== 'string' ||
    !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/.test(
      value,
    ) ||
    !Number.isFinite(Date.parse(value))
  ) {
    fail('occurredAt: geldig tijdstip met tijdzone vereist.');
  }
  date(value.slice(0, 10));
}

export interface OrderData {
  customerType: 'B2B' | 'B2C';
  lines: { sku: string; quantity: number }[];
  designVersion: string;
  promisedDeliveryDate: string;
}

interface OrderEvent {
  eventId: string;
  type: 'order.received';
  source: 'webshop';
  occurredAt: string;
  orderId: string;
  data: OrderData;
}

export function orderEvent(input: unknown): OrderEvent {
  shape(
    input,
    ['eventId', 'type', 'source', 'occurredAt', 'orderId', 'data'],
    'Event',
  );
  if (input.type !== 'order.received' || input.source !== 'webshop')
    fail('Alleen order.received van webshop wordt hier ondersteund.');
  uuid(input.eventId, 'eventId');
  uuid(input.orderId, 'orderId');
  timestamp(input.occurredAt);
  const data = input.data;
  shape(
    data,
    ['customerType', 'lines', 'designVersion', 'promisedDeliveryDate'],
    'Ordergegevens',
  );
  if (data.customerType !== 'B2B' && data.customerType !== 'B2C')
    fail('customerType moet B2B of B2C zijn.');
  if (
    !Array.isArray(data.lines) ||
    data.lines.length < 1 ||
    data.lines.length > 100
  )
    fail('Een order vereist 1–100 regels.');
  const seen = new Set<string>();
  for (const line of data.lines) {
    shape(line, ['sku', 'quantity'], 'Orderregel');
    text(line.sku, 'sku', 64);
    if (seen.has(line.sku.trim()))
      fail('Voeg gelijke SKU’s samen in één orderregel.');
    seen.add(line.sku.trim());
    if (
      typeof line.quantity !== 'number' ||
      !Number.isSafeInteger(line.quantity) ||
      line.quantity <= 0 ||
      line.quantity > 1000000
    )
      fail('quantity moet een positief geheel aantal zijn (maximaal 1000000).');
  }
  text(data.designVersion, 'designVersion');
  date(data.promisedDeliveryDate);
  // Return the original facts: normalisation must not hide a changed retry payload.
  return input as unknown as OrderEvent;
}

export function canonical(value: unknown): string {
  if (Array.isArray(value)) return '[' + value.map(canonical).join(',') + ']';
  if (value && typeof value === 'object') {
    const record = value as Record<string, unknown>;
    return (
      '{' +
      Object.keys(record)
        .sort()
        .map((key) => JSON.stringify(key) + ':' + canonical(record[key]))
        .join(',') +
      '}'
    );
  }
  return JSON.stringify(value);
}
