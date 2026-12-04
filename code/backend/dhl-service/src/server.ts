import { databaseUrl } from '../database-url.js';
import { createApp } from './app.js';
import { readPort } from './config.js';
import { createPrismaClient } from './lib/prisma.js';

const port = readPort(process.env.PORT);
const prisma = createPrismaClient(databaseUrl);
await prisma.$connect();
const app = createApp(prisma, process.env.JWT_SECRET);

const server = app.listen(port, () => {
  console.log(`DHL service listening on port ${port}`);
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
