import { databaseUrl } from '../database-url.js';
import { createApp } from './app.js';
import { readPort } from './config.js';
import { createPrismaClient } from './lib/prisma.js';
import { TransportService } from './services/TransportService.js';

const port = readPort(process.env.PORT);
const prisma = createPrismaClient(databaseUrl);
await prisma.$connect();

const transports = new TransportService(prisma);
let timer: NodeJS.Timeout | undefined;
let stopping = false;

async function syncTransports() {
  const unavailable = await transports.synchronize();
  if (unavailable.length) console.warn('DHL synchronisatie uitgesteld:', unavailable.join(', '));
  if (!stopping) timer = setTimeout(syncTransports, 30_000).unref();
}

const server = createApp(prisma).listen(port, () => {
  void syncTransports();
  console.log(`DHL service listening on port ${port}`);
});

server.on('error', async (error) => {
  console.error(error.message);
  await prisma.$disconnect();
  process.exitCode = 1;
});

function shutdown() {
  stopping = true;
  clearTimeout(timer);
  server.close(() => {
    void prisma.$disconnect().catch((error: unknown) => {
      console.error(error);
      process.exitCode = 1;
    });
  });
}

process.once('SIGINT', shutdown);
process.once('SIGTERM', shutdown);
