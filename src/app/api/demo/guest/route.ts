import { cookies } from "next/headers";
import type { NextRequest } from "next/server";
import { z } from "zod";
import { assertSameOrigin, clientIp, fail, limit, ok, readJson } from "@/lib/api";
import { GUEST_COOKIE, GUEST_MAX_AGE, sealGuest } from "@/lib/auth/guest";
import { createGuest } from "@/services/learners";

const schema = z.object({ sample: z.boolean() });

export async function POST(req: NextRequest) {
  try {
    assertSameOrigin(req);
    // A whole class can share one address, so this only stops bulk creation.
    await limit(`guest:${clientIp(req)}`, 200, 10 * 60_000);
    const { sample } = await readJson(req, schema);
    const profile = await createGuest(sample);
    (await cookies()).set(GUEST_COOKIE, sealGuest(profile.id), {
      httpOnly: true,
      sameSite: "lax",
      secure: req.nextUrl.protocol === "https:",
      path: "/",
      maxAge: GUEST_MAX_AGE,
    });
    return ok({ id: profile.id });
  } catch (e) {
    return fail(e);
  }
}
