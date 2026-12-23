import { randomUUID } from "node:crypto";
import type { PGlite } from "@electric-sql/pglite";
import { beforeAll, describe, expect, it } from "vitest";
import { SupabaseStore } from "@/lib/database/supabase-store";
import { asRole, migratedDb, rpcClient } from "../helpers/pg";
import { player, profile, quiz, room } from "../helpers/fixtures";

/** What a hostile browser holding a valid login can and cannot do directly against the database. */
describe("row level security", () => {
  let db: PGlite;
  const me = profile({ isGuest: false });
  const other = profile({ isGuest: false, displayName: "Other" });
  const mine = quiz(me.id);
  const theirs = quiz(other.id);
  const battle = quiz(me.id);
  const as = <T = Record<string, unknown>>(sql: string) => asRole<T>(db, "authenticated", me.id, sql);

  beforeAll(async () => {
    db = await migratedDb();
    await db.query("insert into auth.users values ($1), ($2)", [me.id, other.id]);
    const store = new SupabaseStore(rpcClient(db));
    for (const p of [me, other]) await store.createProfile(p);
    await store.saveQuiz(mine);
    await store.saveQuiz(theirs);
    await store.saveQuiz(battle, { battle: true });
    await store.createRoom(room({ quizId: battle.id, hostId: me.id, players: [player(me.id)], questions: battle.questions }));
  });

  it("reads only its own profile and quizzes", async () => {
    expect(await as("select id from public.profiles")).toEqual([{ id: me.id }]);
    expect(await as("select id from public.quizzes")).toEqual([{ id: mine.id }]);
    expect(await as(`select count(*)::int as n from public.questions where quiz_id <> '${mine.id}'`)).toEqual([{ n: 0 }]);
  });
  it("edits its own display name but nobody else's", async () => {
    await as(`update public.profiles set display_name = 'Me' where id = '${me.id}'`);
    await as(`update public.profiles set display_name = 'Hacked' where id = '${other.id}'`);
    const { rows } = await db.query("select display_name from public.profiles order by display_name");
    expect(rows).toEqual([{ display_name: "Me" }, { display_name: "Other" }]);
  });
  it.each([
    ["change its own XP", `update public.profiles set xp = 99999`],
    ["change its own streak", `update public.profiles set best_streak = 99`],
    ["insert an XP event", `insert into public.xp_events values ('${me.id}', 'x', 'battle_win', 500)`],
    ["unlock an achievement", `insert into public.user_achievements values ('${me.id}', 'topic-master')`],
    ["set its mastery", `insert into public.concept_mastery values ('${me.id}', 'k', 't', 'c', 100, 1, 1, 0, 0, now())`],
    ["read answer keys", `select * from public.question_answer_keys`],
    ["read live sessions", `select * from public.quiz_sessions`],
    ["read session answers", `select * from public.session_answers`],
    ["read battle rooms", `select * from public.battle_rooms`],
    ["read battle submissions", `select * from public.battle_submissions`],
    ["fake a battle submission", `insert into public.battle_submissions values ('${randomUUID()}', 0, 'x', 0, true, 0, 100, 0, 0, now())`],
    ["call the XP function", `select public.qv_award_xp('${me.id}', '[]'::jsonb)`],
    ["call the quiz reader", `select public.qv_get_quiz('${mine.id}')`],
    ["call the room reader", `select public.qv_get_room('ABC234')`],
  ])("cannot %s", async (_what, sql) => {
    await expect(as(sql)).rejects.toThrow(/permission denied/);
    await expect(asRole(db, "anon", null, sql)).rejects.toThrow(/permission denied/);
  });
  it("lets nobody signed out read profiles", async () => {
    await expect(asRole(db, "anon", null, "select * from public.profiles")).rejects.toThrow(/permission denied/);
  });
});
