import "server-only";
import { createHash, randomBytes, randomInt } from "node:crypto";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { AVATARS } from "@/constants/config";
import { getDb, getStore } from "@/lib/database";
import { accounts } from "@/lib/database/accounts";
import { hasDatabase } from "@/lib/env";
import { AppError } from "@/lib/errors";
import type { Profile } from "@/types";
import { GUEST_COOKIE, openGuest } from "./guest";

const LOGIN_COOKIE = "qv_login";
const LOGIN_DAYS = 30;
const digest = (token: string) => createHash("sha256").update(token).digest("hex");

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

/** Starts a sign-in. The browser holds a random token; the database holds only its hash. */
export async function openLogin(accountId: string, secure: boolean) {
  const token = randomBytes(32).toString("base64url");
  await accounts(getDb()).openLogin(accountId, digest(token), LOGIN_DAYS);
  const jar = await cookies();
  jar.set(LOGIN_COOKIE, token, { httpOnly: true, sameSite: "lax", secure, path: "/", maxAge: LOGIN_DAYS * 86_400 });
  jar.delete(GUEST_COOKIE);
}

/** The stored form of this browser's sign-in token, or null. */
export async function currentLogin(): Promise<string | null> {
  const token = (await cookies()).get(LOGIN_COOKIE)?.value;
  return token && hasDatabase() ? digest(token) : null;
}

export async function signOut() {
  const login = await currentLogin();
  if (login) await accounts(getDb()).closeLogin(login);
  const jar = await cookies();
  jar.delete(LOGIN_COOKIE);
  jar.delete(GUEST_COOKIE);
}

/** The only source of user identity. Client-supplied ids are never read. */
export const getCurrentUser = cache(async (): Promise<Profile | null> => {
  const login = await currentLogin();
  if (login) {
    const profile = await accounts(getDb()).profileFor(login);
    if (profile) return profile;
  }
  const guestId = openGuest((await cookies()).get(GUEST_COOKIE)?.value);
  return guestId ? getStore().getProfile(guestId) : null;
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
