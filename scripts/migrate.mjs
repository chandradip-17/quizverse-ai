// Applies db/migrations/*.sql once each, in order. Runs before every Vercel
// build, so a deployment never meets an older schema. Safe to run repeatedly.
import fs from "node:fs";
import path from "node:path";
import pg from "pg";

const url = process.env.DATABASE_URL_UNPOOLED?.trim() || process.env.DATABASE_URL?.trim();
if (!url) {
  console.log("[migrate] DATABASE_URL is not set. Skipping: the app will run in demo mode.");
  process.exit(0);
}

const dir = path.join(import.meta.dirname, "..", "db", "migrations");
// Same rule as strictSsl in src/lib/database/pg.ts: always check the server's certificate.
const connectionString = url.replace(/\bsslmode=(prefer|require|verify-ca)\b/, "sslmode=verify-full");
const client = new pg.Client({ connectionString, connectionTimeoutMillis: 20_000 });
await client.connect();
try {
  await client.query("begin");
  // Two builds at once take turns.
  await client.query("select pg_advisory_xact_lock(7318420)");
  await client.query("create table if not exists public.schema_migrations (name text primary key, applied_at timestamptz not null default now())");
  const done = new Set((await client.query("select name from public.schema_migrations")).rows.map((r) => r.name));
  const todo = fs.readdirSync(dir).filter((f) => f.endsWith(".sql") && !done.has(f)).sort();
  for (const name of todo) {
    await client.query(fs.readFileSync(path.join(dir, name), "utf8"));
    await client.query("insert into public.schema_migrations (name) values ($1)", [name]);
    console.log(`[migrate] applied ${name}`);
  }
  await client.query("commit");
  console.log(`[migrate] ${todo.length ? "done" : "already up to date"}`);
} catch (e) {
  await client.query("rollback").catch(() => {});
  console.error(`[migrate] failed, nothing was changed: ${e.message}`);
  process.exitCode = 1;
} finally {
  await client.end();
}
