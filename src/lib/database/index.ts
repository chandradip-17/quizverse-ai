import "server-only";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";
import { env, hasSupabase } from "@/lib/env";
import { MemoryStore } from "./memory-store";
import type { Store } from "./store";
import { SupabaseStore } from "./supabase-store";

const g = globalThis as unknown as { __qvStore?: Store };

/** One store per process. Supabase when fully configured, otherwise the local demo store. */
export function getStore(): Store {
  if (g.__qvStore) return g.__qvStore;
  if (hasSupabase()) {
    const admin = createClient(env.supabaseUrl()!, env.supabaseServiceKey()!, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    g.__qvStore = new SupabaseStore(admin);
  } else {
    const file = process.env.VERCEL ? null : path.join(process.env.QUIZVERSE_DATA_DIR ?? path.join(process.cwd(), ".data"), "demo-store.json");
    g.__qvStore = new MemoryStore(file);
  }
  return g.__qvStore;
}
