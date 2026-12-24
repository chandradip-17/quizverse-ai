import { attachDatabasePool } from "@vercel/functions";
import { Pool } from "pg";

/** The one method this app needs from a Postgres client. pg and PGlite both have it. */
export interface Queryable {
  query(text: string, values: unknown[]): Promise<{ rows: unknown[] }>;
}

/** Arguments whose type Postgres cannot infer from the value alone. */
const CASTS: Record<string, "jsonb" | "text[]"> = { p: "jsonb", p_events: "jsonb", p_mastery: "jsonb", p_ids: "text[]" };

/** Calls one SQL function from db/migrations with named arguments and returns its JSON value. */
export async function callFunction<T>(db: Queryable, fn: string, args: Record<string, unknown>): Promise<T> {
  const names = Object.keys(args);
  const params = names.map((n, i) => `${n} => $${i + 1}${CASTS[n] ? `::${CASTS[n]}` : ""}`).join(", ");
  const values = names.map((n) => (CASTS[n] === "jsonb" ? JSON.stringify(args[n]) : args[n]));
  const { rows } = await db.query(`select to_jsonb(public.${fn}(${params})) as v`, values);
  return ((rows[0] as { v: unknown } | undefined)?.v ?? null) as T;
}

/** Neon's URLs say `sslmode=require`. Ask for a checked certificate by name, so no driver update can weaken it. */
export const strictSsl = (url: string) => url.replace(/\bsslmode=(prefer|require|verify-ca)\b/, "sslmode=verify-full");

export function createPool(url: string): Pool {
  const pool = new Pool({
    connectionString: strictSsl(url),
    max: 8,
    idleTimeoutMillis: 10_000,
    connectionTimeoutMillis: 15_000,
    // Every query here takes milliseconds. A silent connection is dead: drop it, so it cannot hold up later requests.
    query_timeout: 10_000,
  });
  // An idle connection can drop when Neon suspends. The pool opens a new one; without a listener Node would exit.
  pool.on("error", (e) => console.error("[db] idle connection lost:", e.message));
  // Closes idle connections before Vercel suspends the function. Does nothing elsewhere.
  attachDatabasePool(pool);
  return pool;
}
