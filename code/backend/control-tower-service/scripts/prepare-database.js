import { mkdir, open } from 'node:fs/promises';
import { dirname } from 'node:path';
import { databasePath } from '../database-url.js';

// Prisma's SQLite migration engine needs the file to exist on first deployment.
await mkdir(dirname(databasePath), { recursive: true });
const file = await open(databasePath, 'a');
await file.close();
