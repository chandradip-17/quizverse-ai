import type { NextRequest } from "next/server";
import { assertSameOrigin, clientIp, fail, limit, ok, readJson } from "@/lib/api";
import { openLogin } from "@/lib/auth/session";
import { registerSchema } from "@/lib/validation/schemas";
import { register } from "@/services/accounts";

export async function POST(req: NextRequest) {
  try {
    assertSameOrigin(req);
    // A whole class can share one address, so this only stops bulk sign-ups.
    await limit(`register:${clientIp(req)}`, 200, 60 * 60_000);
    await openLogin(await register(await readJson(req, registerSchema)), req.nextUrl.protocol === "https:");
    return ok({ signedIn: true });
  } catch (e) {
    return fail(e);
  }
}
