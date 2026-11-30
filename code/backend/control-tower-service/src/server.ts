import 'dotenv/config';
import { databaseUrl } from '../database-url.js';
import { createApp } from './app.js';
import { readPort, readServiceKey } from './config.js';
import { createPrismaClient } from './lib/prisma.js';
import { createPrismaIntakeStore } from './repositories/prismaIntakeStore.js';
import { createPrismaViewStore } from './repositories/prismaViewStore.js';
import { createIntakeService } from './services/orderIntake.js';
import { createOrderQueries } from './services/orderQueries.js';

const port = readPort(process.env.PORT);
const serviceKey = readServiceKey(process.env.CONTROL_TOWER_SERVICE_KEY);
const prisma = createPrismaClient(databaseUrl);
await prisma.$connect();

const intakeService = createIntakeService(createPrismaIntakeStore(prisma));
const orderQueries = createOrderQueries(createPrismaViewStore(prisma));
const server = createApp({ intakeService, orderQueries, serviceKey }).listen(port, () => {
  console.log(`Control Tower service listening on port ${port}`);
});

server.on('error', async (error) => {
  console.error(error.message);
  await prisma.$disconnect();
  process.exitCode = 1;
});

function shutdown() {
  server.close(() => {
    void prisma.$disconnect().catch((error: unknown) => {
      console.error(error);
      process.exitCode = 1;
    });
  });
}

process.once('SIGINT', shutdown);
process.once('SIGTERM', shutdown);
