import express from 'express';

// Importing the app never opens a port or connects to a database.
export const app = express();
app.disable('x-powered-by');

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'dhl-service' });
});

app.use((_req, res) => {
  res.status(404).json({ error: 'Not found' });
});
