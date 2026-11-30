export function readPort(value = '4004'): number {
  const port = Number(value);
  if (!/^\d+$/.test(value) || !Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('PORT must be an integer between 1 and 65535');
  }
  return port;
}

export function readServiceKey(value: string | undefined): string {
  if (!value || value.length < 24) {
    throw new Error('CONTROL_TOWER_SERVICE_KEY must be at least 24 characters');
  }
  return value;
}
