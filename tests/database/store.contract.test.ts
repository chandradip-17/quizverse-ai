import { randomUUID } from "node:crypto";
import type { PGlite } from "@electric-sql/pglite";
import { beforeAll, describe, expect, it } from "vitest";
import { MemoryStore } from "@/lib/database/memory-store";
import type { Store } from "@/lib/database/store";
import { SupabaseStore } from "@/lib/database/supabase-store";
import { answerCurrent, createSession, serveNext } from "@/lib/quiz/session";
import type { BattleRoom, Profile, XpEvent } from "@/types";
import { migratedDb, rpcClient } from "../helpers/pg";
import { player, profile, quiz, room, T0 } from "../helpers/fixtures";

const xp = (key: string, amount: number, kind: XpEvent["kind"] = "correct_answers", createdAt = T0): XpEvent => ({ key, kind, amount, createdAt });

let db: PGlite;
const backends: [string, () => Promise<Store>][] = [
  ["MemoryStore", async () => new MemoryStore()],
  ["SupabaseStore on Postgres", async () => new SupabaseStore(rpcClient((db = await migratedDb())))],
];

describe.each(backends)("%s", (name, make) => {
  let store: Store;
  let user: Profile;
  const real = async (over: Partial<Profile> = {}) => {
    const p = profile({ isGuest: false, ...over });
    if (store.kind === "supabase") await db.query("insert into auth.users values ($1)", [p.id]);
    await store.createProfile(p);
    return p;
  };
  beforeAll(async () => {
    store = await make();
    user = profile();
    await store.createProfile(user);
  });

  it("round-trips profiles and ignores a second create", async () => {
    await store.createProfile({ ...user, displayName: "Impostor" });
    expect(await store.getProfile(user.id)).toEqual(user);
    await store.updateProfile(user.id, { displayName: "Renamed", preferredTopics: ["Physics"], dailyGoal: 20 });
    await store.saveStreak(user.id, { currentStreak: 2, bestStreak: 5, lastActiveDate: "2026-01-15" });
    expect(await store.getProfile(user.id)).toMatchObject({ displayName: "Renamed", preferredTopics: ["Physics"], dailyGoal: 20, currentStreak: 2, bestStreak: 5, lastActiveDate: "2026-01-15" });
    expect(await store.getProfile(randomUUID())).toBeNull();
  });

  it("round-trips a quiz exactly, answer keys included", async () => {
    const q = quiz(user.id, { timeLimit: 30 });
    await store.saveQuiz(q);
    expect(await store.getQuiz(q.id)).toEqual(q);
    expect(await store.listQuizzes(user.id)).toEqual([]);
    await store.setQuizSaved(q.id, randomUUID(), true);
    expect((await store.getQuiz(q.id))!.saved).toBe(false);
    await store.setQuizSaved(q.id, user.id, true);
    expect((await store.listQuizzes(user.id)).map((x) => x.id)).toEqual([q.id]);
  });

  it("round-trips a played session and refuses stale writes", async () => {
    const q = quiz(user.id, { length: 5 });
    await store.saveQuiz(q);
    let s = serveNext(createSession({ id: randomUUID(), userId: user.id, quiz: q, mode: "adaptive", timed: true, mastery: new Map(), now: T0 }), q, new Map(), T0);
    expect(await store.commitSession(s, null)).toBe(true);
    expect(await store.getSession(s.id)).toEqual(s);
    expect(await store.commitSession(s, null)).toBe(false);

    const out = answerCurrent(s, q, new Map(), { questionId: s.currentQuestionId!, selectedIndex: 0 }, T0 + 4000);
    const [a, b] = await Promise.all([store.commitSession(out.session, 0, [out.mastery]), store.commitSession(out.session, 0, [out.mastery])]);
    expect([a, b].filter(Boolean)).toHaveLength(1);
    s = (await store.getSession(s.id))!;
    expect(s).toEqual({ ...out.session, version: 1 });
    expect(await store.getMastery(user.id)).toEqual([out.mastery]);
    expect((await store.listSessions(user.id, 5)).map((x) => x.id)).toEqual([s.id]);
  });

  it("grants each reward once, even when claimed at the same time", async () => {
    const p = profile();
    await store.createProfile(p);
    const claims = await Promise.all([1, 2, 3].map(() => store.awardXp(p.id, [xp("quiz-1", 70), xp("daily", 50, "daily_challenge")])));
    expect(claims.reduce((x, y) => x + y, 0)).toBe(120);
    expect((await store.getProfile(p.id))!.xp).toBe(120);
    expect(await store.awardXp(p.id, [xp("quiz-1", 70), xp("quiz-2", 25, "quiz_complete")])).toBe(25);
    expect(await store.listXpEvents(p.id)).toHaveLength(3);
    expect(await store.unlockAchievements(p.id, ["first-quiz", "streak-3"], T0)).toHaveLength(2);
    expect(await store.unlockAchievements(p.id, ["first-quiz"], T0 + 1)).toEqual([]);
    expect(await store.listAchievements(p.id)).toContainEqual({ achievementId: "first-quiz", unlockedAt: T0 });
  });

  it("ranks registered players by the requested metric and leaves guests out", async () => {
    const [a, b] = [await real({ displayName: "A" }), await real({ displayName: "B" })];
    await store.awardXp(a.id, [xp("old", 400, "correct_answers", T0 - 30 * 86_400_000), xp("new", 10)]);
    await store.awardXp(b.id, [xp("new", 90), xp("w", 75, "battle_win")]);
    const order = async (k: "xp" | "battle", since: number | null) => (await store.leaderboard(k, since, 10)).map((r) => [r.displayName, r.periodXp, r.wins]);
    expect(await order("xp", null)).toEqual([["A", 410, 0], ["B", 165, 1]]);
    expect(await order("xp", T0 - 1)).toEqual([["B", 165, 1], ["A", 10, 0]]);
    expect(await order("battle", null)).toEqual([["B", 165, 1]]);
  });

  it("round-trips battle rooms with compare-and-swap, presence and unique codes", async () => {
    const [h, g] = [profile(), profile()];
    await Promise.all([store.createProfile(h), store.createProfile(g)]);
    const snapshot = quiz(h.id, { length: 5 });
    await store.saveQuiz(snapshot, { battle: true });
    expect(await store.getQuiz(snapshot.id)).toBeNull();
    const r: BattleRoom = room({ quizId: snapshot.id, hostId: h.id, questions: snapshot.questions, players: [player(h.id, { ready: true }), player("bot:1", { isBot: true, botSkill: 0.7, joinedAt: T0 + 1 })] });
    expect(await store.createRoom(r)).toBe(true);
    expect(await store.createRoom({ ...r, id: randomUUID() })).toBe(false);
    expect(await store.getRoom(r.code)).toEqual(r);
    expect(await store.getRoom("ZZZZZZ")).toBeNull();

    await store.touchPlayer(r.code, h.id, T0 + 9000);
    const active: BattleRoom = {
      ...r, status: "active", round: 0, roundStartsAt: T0, roundEndsAt: T0 + 10_000,
      players: [r.players[0], player(g.id, { joinedAt: T0 + 2 })],
      submissions: [{ round: 0, playerId: g.id, selectedIndex: 1, correct: true, responseMs: 900, basePoints: 100, timeBonus: 45, streakBonus: 0, submittedAt: T0 + 900 }],
    };
    expect(await store.commitRoom(active, 0)).toBe(true);
    expect(await store.commitRoom(active, 0)).toBe(false);
    const saved = (await store.getRoom(r.code))!;
    expect(saved.version).toBe(1);
    expect(saved.players.map((p) => p.id)).toEqual([h.id, g.id]);
    expect(saved.players[0].lastSeenAt).toBe(T0 + 9000);
    expect(saved.submissions).toEqual(active.submissions);

    await store.commitRoom({ ...saved, status: "cancelled", cancelReason: "done" }, 1);
    expect(await store.createRoom({ ...r, id: randomUUID(), createdAt: T0 + 5 })).toBe(true);
  });

  it("limits request rates per key", async () => {
    const now = Date.now();
    const hits = [];
    for (let i = 0; i < 4; i++) hits.push(await store.hitRateLimit("k", 3, 60_000, now));
    expect(hits).toEqual([true, true, true, false]);
    expect(await store.hitRateLimit("other", 3, 60_000, now)).toBe(true);
  });

  it("resets a learner without touching the profile name", async () => {
    await store.resetUser(user.id);
    expect(await store.getProfile(user.id)).toMatchObject({ displayName: "Renamed", xp: 0, currentStreak: 0, bestStreak: 0, lastActiveDate: null });
    expect([await store.listSessions(user.id, 9), await store.getMastery(user.id), await store.listQuizzes(user.id)]).toEqual([[], [], []]);
  });

  if (name.startsWith("Supabase")) {
    it("broadcasts a version number, and nothing else, for each committed battle change", async () => {
      const { rows } = await db.query<{ payload: object; event: string; topic: string; private: boolean }>("select payload, event, topic, private from realtime.sent order by n limit 2");
      expect(rows).toEqual([
        { payload: { version: 0 }, event: "changed", topic: "battle:ABC234", private: false },
        { payload: { version: 1 }, event: "changed", topic: "battle:ABC234", private: false },
      ]);
    });
  }
});
