import "server-only";
import { randomInt } from "node:crypto";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createServerClient } from "@supabase/ssr";
import { AVATARS } from "@/constants/config";
import { getStore } from "@/lib/database";
import { env, hasSupabase } from "@/lib/env";
import { AppError } from "@/lib/errors";
import type { Profile } from "@/types";
import { GUEST_COOKIE, openGuest } from "./guest";

export async function supabaseServer() {
  const jar = await cookies();
  return createServerClient(env.supabaseUrl()!, env.supabaseAnonKey()!, {
    cookies: {
      getAll: () => jar.getAll(),
      setAll: (list) => {
        try {
          for (const { name, value, options } of list) jar.set(name, value, options);
        } catch {
          // Server Components cannot set cookies; src/proxy.ts refreshes them.
        }
      },
    },
  });
}

export function newProfile(id: string, opts: { name: string; isGuest: boolean; now: number }): Profile {
  return {
    id,
    displayName: opts.name.trim().slice(0, 40) || "Learner",
    avatar: AVATARS[randomInt(AVATARS.length)],
    xp: 0,
    currentStreak: 0,
    bestStreak: 0,
    lastActiveDate: null,
    preferredTopics: [],
    learningGoal: "",
    dailyGoal: 10,
    isGuest: opts.isGuest,
    hasSampleData: false,
    createdAt: opts.now,
  };
}

/** The only source of user identity. Client-supplied ids are never read. */
export const getCurrentUser = cache(async (): Promise<Profile | null> => {
  const store = getStore();
  const jar = await cookies();
  if (hasSupabase()) {
    const { data } = await (await supabaseServer()).auth.getUser();
    if (data.user) {
      const existing = await store.getProfile(data.user.id);
      if (existing) return existing;
      const name = String(data.user.user_metadata?.display_name ?? "Learner");
      const profile = newProfile(data.user.id, { name, isGuest: false, now: Date.now() });
      await store.createProfile(profile);
      return store.getProfile(profile.id);
    }
  }
  const guestId = openGuest(jar.get(GUEST_COOKIE)?.value);
  return guestId ? store.getProfile(guestId) : null;
});

export async function requireUser(): Promise<Profile> {
  const user = await getCurrentUser();
  if (!user) throw new AppError("unauthenticated", "Sign in or continue as a guest first.");
  return user;
}

export async function requireUserPage(): Promise<Profile> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}
