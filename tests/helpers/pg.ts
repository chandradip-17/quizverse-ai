import fs from "node:fs";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";

/** A real Postgres (compiled to WASM) running the real migrations. */
export async function migratedDb() {
  const db = new PGlite();
  const dir = path.resolve("db/migrations");
  for (const f of fs.readdirSync(dir).sort()) await db.exec(fs.readFileSync(path.join(dir, f), "utf8"));
  return db;
}
