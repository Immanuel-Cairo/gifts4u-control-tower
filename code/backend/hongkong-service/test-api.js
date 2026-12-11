import 'dotenv/config';

const baseUrl = process.env.BASE_URL ?? `http://localhost:${process.env.PORT ?? 4004}`;

const healthResponse = await fetch(`${baseUrl}/health`);
const health = await healthResponse.json();
if (!healthResponse.ok || health.service !== 'hongkong-service') {
  throw new Error(`Healthcheck failed: ${JSON.stringify(health)}`);
}

const shipmentsResponse = await fetch(`${baseUrl}/import/shipments`);
const shipments = await shipmentsResponse.json();
if (
  !shipmentsResponse.ok ||
  !Array.isArray(shipments.data) ||
  shipments.meta?.count !== shipments.data.length
) {
  throw new Error(`Could not list import shipments: ${JSON.stringify(shipments)}`);
}

console.log('Hongkong service API smoke test passed');
