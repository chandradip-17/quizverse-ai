"use client";

import { createBrowserClient } from "@supabase/ssr";

/** Auth and realtime only. All product data goes through this app's own API. */
export const supabaseBrowser = () =>
  createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
