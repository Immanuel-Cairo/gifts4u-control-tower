// Load .env before the route modules are evaluated: they read service URLs at import time
import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { authProxy, AUTH_PATHS } from './routes/auth.js';
import { controlTowerProxy, CONTROL_TOWER_PATHS } from './routes/controlTower.js';
import { dhlProxy, DHL_PATHS } from './routes/dhl.js';
import { printzProxy, PRINTZ_PATHS } from './routes/printz.js';
import { webshopProxy, WEBSHOP_PATHS } from './routes/webshop.js';
import { errorHandler } from './middleware/errorHandling.js';

const PORT = process.env.PORT || 3000;
const NODE_ENV = process.env.NODE_ENV || 'development';

const upstreams = {
  webshopService: process.env.WEBSHOP_SERVICE_URL || 'http://localhost:4002',
  controlTowerService: process.env.CONTROL_TOWER_SERVICE_URL || 'http://localhost:4004',
  printzService: process.env.PRINTZ_SERVICE_URL || 'http://localhost:4000',
  dhlService: process.env.DHL_SERVICE_URL || 'http://localhost:4003',
  authService: process.env.AUTH_SERVICE_URL || 'http://localhost:4001',
};

const app = express();

app.use(express.json());
app.use(cors());

app.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'api-gateway-service',
    environment: NODE_ENV,
    upstreams,
  });
});

app.use(authProxy);
app.use(webshopProxy);
app.use(controlTowerProxy);
app.use(printzProxy);
app.use(dhlProxy);

app.use((_req, res) => {
  res.status(404).json({ error: 'Not found' });
});

app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`API gateway running at http://localhost:${PORT}`);
  console.log(`Environment: ${NODE_ENV}`);
  WEBSHOP_PATHS.forEach((path) => console.log(`→ ${path.padEnd(16)} → ${upstreams.webshopService}`));
  CONTROL_TOWER_PATHS.forEach((path) => console.log(`→ ${path.padEnd(16)} → ${upstreams.controlTowerService}`));
  PRINTZ_PATHS.forEach((path) => console.log(`→ ${path.padEnd(16)} → ${upstreams.printzService}`));
  DHL_PATHS.forEach((path) => console.log(`→ ${path.padEnd(16)} → ${upstreams.dhlService}`));
  AUTH_PATHS.forEach((path) => console.log(`→ ${path.padEnd(16)} → ${upstreams.authService} (public)`));
});
