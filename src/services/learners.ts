import "server-only";
import { randomInt, randomUUID } from "node:crypto";
import { buildAnalytics, starterTopics, summariseSession } from "@/lib/analytics/analytics";
import { newProfile } from "@/lib/auth/session";
import { getStore } from "@/lib/database";
import type { LeaderboardRow } from "@/lib/database/store";
import { DEMO_ROSTER } from "@/lib/demo/roster";
import { seedSampleHistory } from "@/lib/demo/seed";
import { AppError } from "@/lib/errors";
import { achievementProgress, levelForXp, liveStreak, utcDate } from "@/lib/scoring/scoring";
import type { ProfileInput } from "@/lib/validation/schemas";
import type { Profile } from "@/types";
import { dailyChallenge, toSummary } from "./quizzes";

/** Read models for the dashboard, analytics, achievements and leaderboard pages. */

export async function createGuest(withSample: boolean): Promise<Profile> {
  const store = getStore();
  const now = Date.now();
  const profile = newProfile(randomUUID(), { name: `Guest ${randomInt(1000, 9999)}`, isGuest: true, now });
  await store.createProfile(profile);
  if (withSample) await seedSampleHistory(store, profile.id, now);
  return (await store.getProfile(profile.id)) ?? profile;
}

export async function resetDemo(user: Profile, withSample: boolean) {
  if (!user.isGuest) throw new AppError("forbidden", "Only guest sessions can be reset.");
  const store = getStore();
  await store.resetUser(user.id);
  if (withSample) await seedSampleHistory(store, user.id, Date.now());
}

export async function updateProfile(user: Profile, input: ProfileInput) {
  await getStore().updateProfile(user.id, input);
}

export async function getDashboard(user: Profile, now = Date.now()) {
  const store = getStore();
  const [sessions, mastery, xp, quizzes] = await Promise.all([
    store.listSessions(user.id, 100),
    store.getMastery(user.id),
    store.listXpEvents(user.id),
    store.listQuizzes(user.id),
  ]);
  const analytics = buildAnalytics(sessions, mastery, now);
  const today = utcDate(now);
  const daily = dailyChallenge(now);
  const isNew = analytics.answered === 0;
  return {
    analytics,
    isNew,
    level: levelForXp(user.xp),
    streak: liveStreak(user, today),
    xpToday: xp.filter((e) => utcDate(e.createdAt) === today).reduce((n, e) => n + e.amount, 0),
    daily: { ...daily, done: xp.some((e) => e.key === `daily:${daily.date}`) },
    recommendations: analytics.recommendations.length
      ? analytics.recommendations
      : starterTopics(user.preferredTopics),
    savedQuizzes: quizzes.slice(0, 6).map(toSummary),
  };
}
export type Dashboard = Awaited<ReturnType<typeof getDashboard>>;

export async function getAnalytics(user: Profile, days: number, now = Date.now()) {
  const store = getStore();
  const [sessions, mastery] = await Promise.all([store.listSessions(user.id, 200), store.getMastery(user.id)]);
  return {
    analytics: buildAnalytics(sessions, mastery, now, days),
    streak: liveStreak(user, utcDate(now)),
  };
}

/** Everything the Practice Arena lists: scores, unfinished sessions and saved quizzes. */
export async function getPractice(user: Profile) {
  const store = getStore();
  const [sessions, mastery, quizzes] = await Promise.all([
    store.listSessions(user.id, 40),
    store.getMastery(user.id),
    store.listQuizzes(user.id),
  ]);
  return {
    mastery,
    unfinished: sessions.filter((s) => s.status === "active").slice(0, 4).map(summariseSession),
    saved: quizzes.map(toSummary),
  };
}

export async function getAchievements(user: Profile) {
  const store = getStore();
  const [sessions, mastery, xp, unlocked] = await Promise.all([
    store.listSessions(user.id, 200),
    store.getMastery(user.id),
    store.listXpEvents(user.id),
    store.listAchievements(user.id),
  ]);
  return achievementProgress({
    sessions,
    mastery,
    bestStreak: user.bestStreak,
    battleWins: xp.filter((e) => e.kind === "battle_win").length,
    unlocked,
  });
}

export type Board = "global" | "weekly" | "battle";
export interface RankedRow extends LeaderboardRow {
  rank: number;
  level: number;
  isYou: boolean;
  isDemo: boolean;
}
export interface LeaderboardView {
  board: Board;
  rows: RankedRow[];
  you: RankedRow | null;
  /** True when the other players are fictional. */
  demo: boolean;
}

/**
 * Guests see themselves among a labelled fictional roster and never appear on
 * the real board. Registered players see only real, stored results.
 */
export async function getLeaderboard(user: Profile, board: Board, now = Date.now()): Promise<LeaderboardView> {
  const store = getStore();
  const since = board === "weekly" ? now - 7 * 86_400_000 : null;
  const metric = (r: LeaderboardRow) => (board === "battle" ? r.wins : r.periodXp);
  let rows: (LeaderboardRow & { isDemo: boolean })[];
  if (user.isGuest) {
    const xp = await store.listXpEvents(user.id);
    const recent = xp.filter((e) => since === null || e.createdAt >= since);
    const mine: LeaderboardRow = {
      id: user.id,
      displayName: user.displayName,
      avatar: user.avatar,
      xp: user.xp,
      periodXp: recent.reduce((n, e) => n + e.amount, 0),
      wins: recent.filter((e) => e.kind === "battle_win").length,
    };
    const roster = DEMO_ROSTER.map((r) => ({ ...r, periodXp: board === "weekly" ? r.periodXp : r.xp, isDemo: true }));
    rows = [...roster, { ...mine, isDemo: false }];
  } else {
    rows = (await store.leaderboard(board === "battle" ? "battle" : "xp", since, 100)).map((r) => ({ ...r, isDemo: false }));
  }
  rows.sort((a, b) => metric(b) - metric(a) || b.xp - a.xp || a.displayName.localeCompare(b.displayName));
  let rank = 0;
  const ranked = rows.map((r, i): RankedRow => {
    if (i === 0 || metric(rows[i - 1]) !== metric(r)) rank = i + 1;
    return { ...r, rank, level: levelForXp(r.xp).level, isYou: r.id === user.id };
  });
  return { board, rows: ranked, you: ranked.find((r) => r.isYou) ?? null, demo: user.isGuest };
}
