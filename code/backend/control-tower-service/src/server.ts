import 'dotenv/config';
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { createControlTower } from './app.js';

const database = resolve(
  process.env.DATABASE_PATH || '.data/control-tower.sqlite',
);
mkdirSync(dirname(database), { recursive: true });
const controlTower = createControlTower({
  database,
  serviceKey: process.env.WEBSHOP_SERVICE_TOKEN,
  partnerKeys: {
    dhl: process.env.DHL_SERVICE_TOKEN || '',
    printz: process.env.PRINTZ_SERVICE_TOKEN || '',
  },
  jwtSecret: process.env.JWT_SECRET,
});
const port = Number(process.env.PORT || 4005);
controlTower.server.listen(port, () =>
  console.log(`Control Tower service running on port ${port}`),
);
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.once(signal, () => {
    controlTower.server.close(() => {
      controlTower.db.close();
    });
    controlTower.server.closeIdleConnections();
  });
}
