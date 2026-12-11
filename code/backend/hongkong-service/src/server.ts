import 'dotenv/config';
import { app } from './app.js';
import { readPort } from './config.js';
import { prisma } from './lib/prisma.js';

const port = readPort(process.env.PORT);
await prisma.$connect();

const server = app.listen(port, () => {
  console.log(`Hongkong service listening on port ${port}`);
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
