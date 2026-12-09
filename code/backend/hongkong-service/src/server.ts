import 'dotenv/config';
import { app } from './app.js';
import { readPort } from './config.js';

const port = readPort(process.env.PORT);
const server = app.listen(port, () => {
  console.log(`Hongkong service listening on port ${port}`);
});

server.on('error', (error) => {
  console.error(error);
  process.exitCode = 1;
});

function shutdown() {
  server.close((error) => {
    if (error) {
      console.error(error);
      process.exitCode = 1;
    }
  });
}

process.once('SIGINT', shutdown);
process.once('SIGTERM', shutdown);
