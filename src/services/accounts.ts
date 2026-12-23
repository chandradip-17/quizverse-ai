import "server-only";
import { randomUUID } from "node:crypto";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { currentLogin, newProfile } from "@/lib/auth/session";
import { getDb } from "@/lib/database";
import { accounts } from "@/lib/database/accounts";
import { hasDatabase } from "@/lib/env";
import { AppError } from "@/lib/errors";
import type { ChangePasswordInput, LoginInput, RegisterInput } from "@/lib/validation/schemas";
import type { Profile } from "@/types";

function db() {
  if (!hasDatabase()) throw new AppError("not_found", "Accounts are turned off on this server.");
  return accounts(getDb());
}

/** Returns the new account's id. */
export async function register({ displayName, email, password }: RegisterInput): Promise<string> {
  const store = db();
  const profile = newProfile(randomUUID(), { name: displayName, isGuest: false, now: Date.now() });
  if (!(await store.register(profile, email, await hashPassword(password)))) {
    throw new AppError("conflict", "That email already has an account. Log in instead.");
  }
  return profile.id;
}

/** One message for both failures, so it does not reveal which emails have accounts. */
export async function logIn({ email, password }: LoginInput): Promise<string> {
  const found = await db().find(email);
  if (!(await verifyPassword(password, found?.hash ?? null))) {
    throw new AppError("bad_request", "That email and password don't match an account.");
  }
  return found!.id;
}

export async function changePassword(user: Profile, { current, password }: ChangePasswordInput) {
  const store = db();
  const login = await currentLogin();
  if (user.isGuest || !login) throw new AppError("forbidden", "Log in to an account first.");
  if (!(await verifyPassword(current, await store.hashOf(user.id)))) {
    throw new AppError("bad_request", "Your current password is not right.");
  }
  await store.setPassword(user.id, await hashPassword(password), login);
}
