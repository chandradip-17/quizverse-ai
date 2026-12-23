import "server-only";
import path from "node:path";
import { env } from "@/lib/env";
import { MemoryStore } from "./memory-store";
import { createPool, type Queryable } from "./pg";
import { PostgresStore } from "./postgres-store";
import type { Store } from "./store";

const g = globalThis as unknown as { __qvStore?: Store; __qvDb?: Queryable };

/** One connection pool per process. Only call this when hasDatabase() is true. */
export function getDb(): Queryable {
  const url = env.databaseUrl();
  if (!url) throw new Error("DATABASE_URL is not set.");
  return (g.__qvDb ??= createPool(url));
}

/** One store per process. Postgres when DATABASE_URL is set, otherwise the local demo store. */
export function getStore(): Store {
  if (g.__qvStore) return g.__qvStore;
  if (env.databaseUrl()) return (g.__qvStore = new PostgresStore(getDb()));
  const file = process.env.VERCEL ? null : path.join(process.env.QUIZVERSE_DATA_DIR ?? path.join(process.cwd(), ".data"), "demo-store.json");
  return (g.__qvStore = new MemoryStore(file));
}
