export class HttpError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

export interface OrderLine {
  sku: string;
  quantity: number;
}

export interface OrderReceivedEvent {
  eventId: string;
  type: 'order.received';
  source: 'webshop';
  occurredAt: string;
  orderId: string;
  data: {
    customerType: 'B2B' | 'B2C';
    lines: OrderLine[];
    designVersion: string;
    promisedDeliveryDate: string;
  };
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const DATE_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/;

function fail(message: string): never {
  throw new HttpError(422, 'VALIDATION', message);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function exactKeys(value: Record<string, unknown>, keys: string[], name: string): void {
  const actual = Object.keys(value).sort();
  const expected = [...keys].sort();
  if (actual.length !== expected.length || expected.some((key, index) => actual[index] !== key)) {
    fail(`${name}: ontbrekende of onbekende velden.`);
  }
}

function text(value: unknown, name: string, max = 100): string {
  if (typeof value !== 'string' || !value.trim() || value.length > max) {
    fail(`${name}: geldige tekst vereist (maximaal ${max} tekens).`);
  }
  return value.trim();
}

function uuid(value: unknown, name: string): string {
  if (typeof value !== 'string' || !UUID.test(value)) fail(`${name}: UUID vereist.`);
  return value;
}

function calendarDate(value: unknown): string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    fail('promisedDeliveryDate: geldige kalenderdatum (YYYY-MM-DD) vereist.');
  }
  const parsed = Date.parse(`${value}T00:00:00Z`);
  if (!Number.isFinite(parsed) || new Date(parsed).toISOString().slice(0, 10) !== value) {
    fail('promisedDeliveryDate: geldige kalenderdatum (YYYY-MM-DD) vereist.');
  }
  return value;
}

/** Accept only the local PoC slice: an order.received event from the webshop. */
export function parseOrderEvent(input: unknown): OrderReceivedEvent {
  if (!isRecord(input)) fail('Event moet een JSON-object zijn.');
  exactKeys(input, ['eventId', 'type', 'source', 'occurredAt', 'orderId', 'data'], 'Event');

  const eventId = uuid(input.eventId, 'eventId');
  const orderId = uuid(input.orderId, 'orderId');
  if (input.type !== 'order.received') fail('type: alleen order.received wordt ondersteund.');
  if (input.source !== 'webshop') fail('source: alleen webshop wordt ondersteund.');
  if (typeof input.occurredAt !== 'string' || !DATE_TIME.test(input.occurredAt) || !Number.isFinite(Date.parse(input.occurredAt))) {
    fail('occurredAt: geldige UTC-tijd vereist.');
  }
  if (!isRecord(input.data)) fail('data: ordergegevens ontbreken.');
  exactKeys(input.data, ['customerType', 'lines', 'designVersion', 'promisedDeliveryDate'], 'data');

  const { customerType, lines, designVersion, promisedDeliveryDate } = input.data;
  if (customerType !== 'B2B' && customerType !== 'B2C') fail('customerType: B2B of B2C vereist.');
  if (!Array.isArray(lines) || lines.length < 1 || lines.length > 100) fail('lines: 1 tot 100 regels vereist.');

  const parsedLines = lines.map((line, index) => {
    if (!isRecord(line)) fail(`lines[${index}]: regel moet een object zijn.`);
    exactKeys(line, ['sku', 'quantity'], `lines[${index}]`);
    const sku = text(line.sku, `lines[${index}].sku`, 64);
    const quantity = line.quantity;
    if (typeof quantity !== 'number' || !Number.isInteger(quantity) || quantity < 1 || quantity > 1_000_000) {
      fail(`lines[${index}].quantity: positief geheel getal vereist.`);
    }
    return { sku, quantity };
  });

  return {
    eventId,
    type: 'order.received',
    source: 'webshop',
    occurredAt: input.occurredAt,
    orderId,
    data: {
      customerType,
      lines: parsedLines,
      designVersion: text(designVersion, 'designVersion'),
      promisedDeliveryDate: calendarDate(promisedDeliveryDate),
    },
  };
}

/** Stable representation so a retry with reordered JSON keys is still a duplicate. */
export function canonical(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`;
  if (isRecord(value)) {
    const entries = Object.entries(value).sort(([left], [right]) => left.localeCompare(right));
    return `{${entries.map(([key, nested]) => `${JSON.stringify(key)}:${canonical(nested)}`).join(',')}}`;
  }
  return JSON.stringify(value) ?? 'null';
}
