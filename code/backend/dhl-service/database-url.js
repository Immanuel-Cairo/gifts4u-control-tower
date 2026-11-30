import 'dotenv/config';
import { resolve } from 'node:path';

const configuredUrl = process.env.DATABASE_URL || 'file:./data/database.sqlite';
if (!configuredUrl.startsWith('file:') || configuredUrl.length === 5) {
  throw new Error('DATABASE_URL must be a file: URL for a SQLite database');
}

// Prisma CLI and the runtime adapter must resolve relative paths identically.
export const databasePath = resolve(configuredUrl.slice(5));
export const databaseUrl = `file:${databasePath.replaceAll('\\', '/')}`;
