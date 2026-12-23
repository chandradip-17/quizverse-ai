import type { NextRequest } from "next/server";
import { assertSameOrigin, fail, ok } from "@/lib/api";
import { signOut } from "@/lib/auth/session";

export async function POST(req: NextRequest) {
  try {
    assertSameOrigin(req);
    await signOut();
    return ok({ signedOut: true });
  } catch (e) {
    return fail(e);
  }
}
