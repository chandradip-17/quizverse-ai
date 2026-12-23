import fs from "node:fs";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import type { RpcClient } from "@/lib/database/supabase-store";

/**
 * A real Postgres (compiled to WASM) running the real migrations. Only the parts
 * Supabase itself provides are stubbed: its roles, auth.uid() and realtime.send().
 */
const SUPABASE_STUB = `
  create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
  create schema auth; create table auth.users (id uuid primary key);
  create function auth.uid() returns uuid language sql stable as
    $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  grant usage on schema auth to anon, authenticated, service_role;
  create schema realtime;
  create table realtime.sent (n serial, payload jsonb, event text, topic text, private boolean);
  create function realtime.send(payload jsonb, event text, topic text, private boolean default true) returns void
    language sql as $$ insert into realtime.sent (payload, event, topic, private) values ($1, $2, $3, $4) $$;
  grant usage on schema public to anon, authenticated, service_role;
  alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
  alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
`;

export async function migratedDb() {
  const db = new PGlite();
  await db.exec(SUPABASE_STUB);
  const dir = path.resolve("supabase/migrations");
  for (const f of fs.readdirSync(dir).sort()) await db.exec(fs.readFileSync(path.join(dir, f), "utf8"));
  await db.exec(fs.readFileSync("supabase/seed.sql", "utf8"));
  return db;
}

const ARG_TYPES: Record<string, string> = {
  p: "jsonb", p_events: "jsonb", p_mastery: "jsonb", p_ids: "text[]", p_battle: "boolean", p_saved: "boolean",
};

/** Stands in for PostgREST: named arguments in, one JSON value out, as service_role. */
export function rpcClient(db: PGlite): RpcClient {
  const rpc = async (fn: string, args: Record<string, unknown> = {}) => {
    try {
      const names = Object.keys(args);
      const call = names.map((n, i) => `${n} => $${i + 1}${ARG_TYPES[n] ? `::${ARG_TYPES[n]}` : ""}`).join(", ");
      const values = names.map((n) => (ARG_TYPES[n] === "jsonb" ? JSON.stringify(args[n]) : args[n]));
      const data = await db.transaction(async (tx) => {
        await tx.exec("set local role service_role");
        const r = await tx.query<{ v: unknown }>(`select to_jsonb(public.${fn}(${call})) as v`, values);
        return r.rows[0]?.v ?? null;
      });
      return { data, error: null };
    } catch (e) {
      return { data: null, error: { message: (e as Error).message } };
    }
  };
  return { rpc } as unknown as RpcClient;
}

/** Runs SQL as a browser would: a role plus a JWT subject. */
export async function asRole<T>(db: PGlite, role: "anon" | "authenticated", sub: string | null, sql: string) {
  return db.transaction(async (tx) => {
    await tx.exec(`set local role ${role}; set local request.jwt.claim.sub = '${sub ?? ""}'`);
    return (await tx.query<T>(sql)).rows;
  });
}
