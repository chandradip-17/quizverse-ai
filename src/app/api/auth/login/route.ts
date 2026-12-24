import type { NextRequest } from "next/server";
import { assertSameOrigin, clientIp, fail, limit, ok, readJson } from "@/lib/api";
import { openLogin } from "@/lib/auth/session";
import { loginSchema } from "@/lib/validation/schemas";
import { logIn } from "@/services/accounts";

export async function POST(req: NextRequest) {
  try {
    assertSameOrigin(req);
    // A whole class can share one address, so the tight limit is the one per account below.
    await limit(`login:${clientIp(req)}`, 200, 10 * 60_000);
    const body = await readJson(req, loginSchema);
    // Guessing one password from many addresses is just as slow.
    await limit(`login:${body.email}`, 10, 10 * 60_000);
    await openLogin(await logIn(body), req.nextUrl.protocol === "https:");
    return ok({ signedIn: true });
  } catch (e) {
    return fail(e);
  }
}
