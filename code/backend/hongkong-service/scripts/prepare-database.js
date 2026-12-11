import { mkdir, open } from 'node:fs/promises';
import { dirname } from 'node:path';
import { databasePath } from '../database-url.js';

await mkdir(dirname(databasePath), { recursive: true });
const file = await open(databasePath, 'a');
await file.close();
