#!/usr/bin/env node
/**
 * Plain SQL migration runner for Neon Postgres.
 * Usage:
 *   node --env-file=.env scripts/migrate.mjs
 *   (or --env-file=.env.local)
 *
 * Uses DATABASE_URL_UNPOOLED (direct connection) and records applied
 * filenames in public.schema_migrations. Never auto-runs at app boot.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const migrationsDir = path.resolve(__dirname, "..", "migrations");

const connectionString = process.env.DATABASE_URL_UNPOOLED?.trim();
if (!connectionString) {
  console.error(
    "ERROR: DATABASE_URL_UNPOOLED is required to run migrations.\n" +
      "Run with: node --env-file=.env scripts/migrate.mjs"
  );
  process.exit(1);
}

const client = new pg.Client({
  connectionString,
  ssl: connectionString.includes("localhost")
    ? false
    : { rejectUnauthorized: false },
});

async function run() {
  await client.connect();

  await client.query(`
    create table if not exists public.schema_migrations (
      filename text primary key,
      applied_at timestamptz not null default now()
    );
  `);

  const appliedRes = await client.query(
    "select filename from public.schema_migrations order by filename asc"
  );
  const applied = new Set(appliedRes.rows.map((r) => r.filename));

  const files = fs
    .readdirSync(migrationsDir)
    .filter((f) => f.endsWith(".sql"))
    .sort((a, b) => a.localeCompare(b));

  let count = 0;
  for (const file of files) {
    if (applied.has(file)) {
      console.log(`  skip  ${file} (already applied)`);
      continue;
    }

    const sql = fs.readFileSync(path.join(migrationsDir, file), "utf8");
    console.log(`  apply ${file}...`);

    try {
      await client.query("begin");
      await client.query(sql);
      await client.query(
        "insert into public.schema_migrations (filename) values ($1)",
        [file]
      );
      await client.query("commit");
      console.log(`  done  ${file}`);
      count += 1;
    } catch (err) {
      await client.query("rollback");
      console.error(`  FAIL  ${file}:`, err instanceof Error ? err.message : err);
      process.exitCode = 1;
      break;
    }
  }

  await client.end();
  if (!process.exitCode) {
    console.log(
      count === 0
        ? "All migrations are already up to date."
        : `Applied ${count} migration(s) successfully.`
    );
  }
}

run().catch((err) => {
  console.error("Migration runner error:", err instanceof Error ? err.message : err);
  process.exit(1);
});
