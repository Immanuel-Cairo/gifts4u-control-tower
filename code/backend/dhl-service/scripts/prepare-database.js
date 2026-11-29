import { mkdir, open } from 'node:fs/promises';
import { dirname } from 'node:path';
import { databasePath } from '../database-url.js';

// Prisma's SQLite migration engine needs the file to exist on first deployment.
// Append mode creates an empty file without truncating an existing database.
await mkdir(dirname(databasePath), { recursive: true });
const file = await open(databasePath, 'a');
await file.close();
