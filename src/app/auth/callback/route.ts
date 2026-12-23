import { NextResponse, type NextRequest } from "next/server";
import { supabaseServer } from "@/lib/auth/session";
import { hasSupabase } from "@/lib/env";

/** Landing point for the links in Supabase's confirmation and password reset emails. */
export async function GET(req: NextRequest) {
  const code = req.nextUrl.searchParams.get("code");
  // Only these two destinations exist, so there is nothing to redirect elsewhere.
  const next = req.nextUrl.searchParams.get("next") === "/reset-password" ? "/reset-password" : "/dashboard";
  if (hasSupabase() && code) {
    const { error } = await (await supabaseServer()).auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(next, req.nextUrl.origin));
  }
  return NextResponse.redirect(new URL("/login?error=link", req.nextUrl.origin));
}
