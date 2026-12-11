import { databaseUrl } from '../database-url.js';
import { createApp } from './app.js';
import { readPort } from './config.js';
import { createPrismaClient } from './lib/prisma.js';
import { CapacityExceptionService } from './services/CapacityExceptionService.js';

const port = readPort(process.env.PORT);
const prisma = createPrismaClient(databaseUrl);
await prisma.$connect();
const controlTower = process.env.CONTROL_TOWER_PARTNER_EVENTS_URL && process.env.CONTROL_TOWER_TOKEN
  ? { url: process.env.CONTROL_TOWER_PARTNER_EVENTS_URL, token: process.env.CONTROL_TOWER_TOKEN } : undefined;
const app = createApp(prisma, process.env.JWT_SECRET, controlTower);
const outbox = new CapacityExceptionService(prisma, controlTower);
let flushing = false;
const flush = async () => {
  if (flushing) return;
  flushing = true;
  try { await outbox.flushPending(); } catch { console.error('DHL exception delivery will be retried'); }
  finally { flushing = false; }
};
const deliveryTimer = controlTower ? setInterval(() => { void flush(); }, 30000) : undefined;
deliveryTimer?.unref();
if (controlTower) void flush();

const server = app.listen(port, () => {
  console.log(`DHL service listening on port ${port}`);
});

server.on('error', async (error) => {
  console.error(error.message);
  await prisma.$disconnect();
  process.exitCode = 1;
});

function shutdown() {
  if (deliveryTimer) clearInterval(deliveryTimer);
  server.close(() => {
    void prisma.$disconnect().catch((error: unknown) => {
      console.error(error);
      process.exitCode = 1;
    });
  });
}

process.once('SIGINT', shutdown);
process.once('SIGTERM', shutdown);
