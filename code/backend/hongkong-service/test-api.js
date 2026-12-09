const baseUrl = process.env.BASE_URL ?? 'http://localhost:4004';

const response = await fetch(`${baseUrl}/health`);
if (!response.ok) {
  throw new Error(`Healthcheck failed with HTTP ${response.status}`);
}

const health = await response.json();
if (health.status !== 'ok' || health.service !== 'hongkong-service') {
  throw new Error(`Unexpected healthcheck response: ${JSON.stringify(health)}`);
}

console.log('Hongkong service API smoke test passed');
