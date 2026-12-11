import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3';
import { databaseUrl } from '../../database-url.js';
import { PrismaClient } from '../generated/prisma/client.js';

export function createPrismaClient(url: string) {
  return new PrismaClient({ adapter: new PrismaBetterSqlite3({ url }) });
}

export const prisma = createPrismaClient(databaseUrl);
