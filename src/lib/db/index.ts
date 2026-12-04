import { Kysely, PostgresDialect } from "kysely";
import { Pool } from "pg";
import type { Database } from "./types";

const globalForDb = globalThis as unknown as {
  __folioPgPool?: Pool;
  __folioKysely?: Kysely<Database>;
};

export function isDatabaseConfigured(): boolean {
  const url = process.env.DATABASE_URL?.trim() ?? "";
  return (
    url.length > 0 &&
    !url.includes("ep-example-pooler") &&
    !url.includes("user:password@")
  );
}

export function getPgPool(): Pool {
  if (!globalForDb.__folioPgPool) {
    const connectionString = process.env.DATABASE_URL?.trim();
    if (!connectionString) {
      throw new Error(
        "DATABASE_URL is not configured. Add your Neon pooled connection string to .env.local."
      );
    }

    globalForDb.__folioPgPool = new Pool({
      connectionString,
      max: 10,
      idleTimeoutMillis: 20_000,
      connectionTimeoutMillis: 10_000,
      ssl: connectionString.includes("localhost")
        ? false
        : { rejectUnauthorized: false },
    });
  }
  return globalForDb.__folioPgPool;
}

export function getDb(): Kysely<Database> {
  if (!globalForDb.__folioKysely) {
    globalForDb.__folioKysely = new Kysely<Database>({
      dialect: new PostgresDialect({
        pool: getPgPool(),
      }),
    });
  }
  return globalForDb.__folioKysely;
}

export function getOptionalDb(): Kysely<Database> | null {
  if (!isDatabaseConfigured()) return null;
  return getDb();
}
