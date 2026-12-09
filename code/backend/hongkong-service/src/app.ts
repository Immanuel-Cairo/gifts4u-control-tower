import express from 'express';
import cors from 'cors';

export const app = express();
app.disable('x-powered-by');
app.use(express.json());
app.use(cors());

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'hongkong-service' });
});

app.use((_req, res) => {
  res.status(404).json({ error: 'Not found' });
});
