import "server-only";
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { env } from "@/lib/env";

export const GUEST_COOKIE = "qv_guest";
export const GUEST_MAX_AGE = 60 * 60 * 24 * 30;

let cached: Buffer | null = null;
function secret(): Buffer {
  if (cached) return cached;
  const configured = env.sessionSecret();
  if (configured) return (cached = Buffer.from(configured));
  // Derive a stable secret when Supabase is set up, so every instance agrees.
  const service = env.supabaseServiceKey();
  if (service) return (cached = createHmac("sha256", service).update("qv-guest-cookie").digest());
  // Local demo: keep a random secret on disk so a restart does not log guests out.
  const file = path.join(process.env.QUIZVERSE_DATA_DIR ?? path.join(process.cwd(), ".data"), "guest-secret");
  try {
    return (cached = fs.readFileSync(file));
  } catch {
    cached = randomBytes(32);
    try {
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, cached, { mode: 0o600 });
    } catch {
      // Read-only disk: the secret lives as long as this process.
    }
    return cached;
  }
}

const sign = (id: string) => createHmac("sha256", secret()).update(id).digest("base64url");

export const sealGuest = (id: string) => `${id}.${sign(id)}`;

export function openGuest(value: string | undefined): string | null {
  if (!value) return null;
  const dot = value.lastIndexOf(".");
  if (dot < 1) return null;
  const id = value.slice(0, dot);
  const given = Buffer.from(value.slice(dot + 1));
  const expected = Buffer.from(sign(id));
  return given.length === expected.length && timingSafeEqual(given, expected) ? id : null;
}
