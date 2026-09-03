import 'server-only';

import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from './schema';

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error('DATABASE_URL is not set');
}

declare global {
  var __hakedeSql__: ReturnType<typeof postgres> | undefined;
}

const sql =
  globalThis.__hakedeSql__ ??
  postgres(connectionString, {
    max: 10,
    prepare: false,
    ssl:
      connectionString.includes('supabase.co') || connectionString.includes('supabase.com')
        ? 'require'
        : undefined
  });

if (process.env.NODE_ENV !== 'production') {
  globalThis.__hakedeSql__ = sql;
}

export const db = drizzle(sql, { schema });

export type Database = typeof db;
export * from './schema';
