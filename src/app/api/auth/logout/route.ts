import { cookies } from "next/headers";
import type { NextRequest } from "next/server";
import { assertSameOrigin, fail, ok } from "@/lib/api";
import { GUEST_COOKIE } from "@/lib/auth/guest";
import { supabaseServer } from "@/lib/auth/session";
import { hasSupabase } from "@/lib/env";

export async function POST(req: NextRequest) {
  try {
    assertSameOrigin(req);
    if (hasSupabase()) await (await supabaseServer()).auth.signOut();
    (await cookies()).delete(GUEST_COOKIE);
    return ok({ signedOut: true });
  } catch (e) {
    return fail(e);
  }
}
