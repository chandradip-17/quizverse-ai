import { randomUUID } from "node:crypto";
import type { PGlite } from "@electric-sql/pglite";
import { beforeAll, describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { accounts } from "@/lib/database/accounts";
import { strictSsl } from "@/lib/database/pg";
import { migratedDb } from "../helpers/pg";
import { profile } from "../helpers/fixtures";

describe("passwords", () => {
  it("accepts the right password only, and never stores it", async () => {
    const hash = await hashPassword("correct horse");
    expect(hash).not.toContain("correct horse");
    expect(await hashPassword("correct horse")).not.toBe(hash);
    expect(await verifyPassword("correct horse", hash)).toBe(true);
    expect(await verifyPassword("Correct horse", hash)).toBe(false);
  });
  it("refuses every password when there is no account", async () => {
    expect(await verifyPassword("no account", null)).toBe(false);
  });
});

it("always checks the database certificate, except where SSL is switched off for local tests", () => {
  expect(strictSsl("postgres://h/db?sslmode=require&channel_binding=require")).toBe("postgres://h/db?sslmode=verify-full&channel_binding=require");
  expect(strictSsl("postgres://h/db?sslmode=disable")).toBe("postgres://h/db?sslmode=disable");
});

describe("accounts", () => {
  let db: PGlite;
  let store: ReturnType<typeof accounts>;
  const me = profile({ isGuest: false, displayName: "Me" });
  beforeAll(async () => {
    db = await migratedDb();
    store = accounts(db);
    expect(await store.register(me, "me@example.test", "hash-1")).toBe(true);
  });

  it("creates one account per email, whatever its case, and leaves no orphan profile", async () => {
    const second = profile({ isGuest: false });
    expect(await store.register(second, "ME@Example.test", "hash-2")).toBe(false);
    expect((await db.query("select 1 from public.profiles where id = $1", [second.id])).rows).toEqual([]);
    expect(await store.find("Me@example.test")).toEqual({ id: me.id, hash: "hash-1" });
    expect(await store.find("nobody@example.test")).toBeNull();
  });
  it("opens and closes sign-ins", async () => {
    await store.openLogin(me.id, "token-a", 30);
    expect(await store.profileFor("token-a")).toEqual(me);
    expect(await store.profileFor("token-b")).toBeNull();
    await store.closeLogin("token-a");
    expect(await store.profileFor("token-a")).toBeNull();
  });
  it("ignores an expired sign-in", async () => {
    await store.openLogin(me.id, "old", -1);
    expect(await store.profileFor("old")).toBeNull();
  });
  it("signs other devices out when the password changes", async () => {
    await store.openLogin(me.id, "phone", 30);
    await store.openLogin(me.id, "laptop", 30);
    await store.setPassword(me.id, "hash-3", "laptop");
    expect(await store.hashOf(me.id)).toBe("hash-3");
    expect(await store.profileFor("phone")).toBeNull();
    expect((await store.profileFor("laptop"))?.id).toBe(me.id);
  });
});

/** The server connects as the owner. Any other database role must start with nothing. */
describe("other database roles", () => {
  let db: PGlite;
  beforeAll(async () => {
    db = await migratedDb();
    await db.exec("create role visitor nologin");
  });
  it.each([
    ["read profiles", "select * from public.profiles"],
    ["read password hashes", "select * from public.accounts"],
    ["read sign-ins", "select * from public.logins"],
    ["read answer keys", "select * from public.question_answer_keys"],
    ["read live sessions", "select * from public.quiz_sessions"],
    ["read battle submissions", "select * from public.battle_submissions"],
    ["change XP", "update public.profiles set xp = 99999"],
    ["call the XP function", `select public.qv_award_xp('${randomUUID()}', '[]'::jsonb)`],
    ["call the account lookup", "select public.qv_find_account('me@example.test')"],
  ])("cannot %s", async (_what, sql) => {
    await expect(
      db.transaction(async (tx) => {
        await tx.exec("set local role visitor");
        await tx.query(sql);
      }),
    ).rejects.toThrow(/permission denied/);
  });
});
