import { ACHIEVEMENTS, ADAPTIVE, LEVELS, SCORING, type AchievementId } from "@/constants/config";
import type { ConceptMastery, Profile, QuizSession, UserAchievement } from "@/types";

/* Quiz points, battle points, XP levels, streaks and achievements. All pure. */

/** Solo quizzes: flat points, never negative, no speed bonus. */
export const quizPoints = (correct: boolean) => (correct ? SCORING.base : 0);

/**
 * Battle points = 100 + time bonus (0-50, linear in time left)
 *               + streak bonus (10 per extra consecutive correct answer, max 50).
 * A wrong answer scores 0 and resets the streak.
 */
export function battlePoints(args: {
  correct: boolean;
  responseMs: number;
  limitMs: number;
  /** Consecutive correct answers including this one. */
  streak: number;
}): { basePoints: number; timeBonus: number; streakBonus: number; total: number } {
  if (!args.correct) return { basePoints: 0, timeBonus: 0, streakBonus: 0, total: 0 };
  const left = Math.max(0, Math.min(1, 1 - args.responseMs / args.limitMs));
  const timeBonus = Math.round(SCORING.maxTimeBonus * left);
  const streakBonus = Math.min(
    SCORING.maxStreakBonus,
    Math.max(0, args.streak - 1) * SCORING.streakStep,
  );
  return {
    basePoints: SCORING.base,
    timeBonus,
    streakBonus,
    total: SCORING.base + timeBonus + streakBonus,
  };
}

export function levelForXp(xp: number) {
  const current = [...LEVELS].reverse().find((l) => xp >= l.xp) ?? LEVELS[0];
  const next = LEVELS.find((l) => l.level === current.level + 1) ?? null;
  const span = next ? next.xp - current.xp : 1;
  return {
    level: current.level,
    name: current.name,
    floor: current.xp,
    nextAt: next?.xp ?? null,
    nextName: next?.name ?? null,
    progress: next ? (xp - current.xp) / span : 1,
  };
}

/* ------------------------------------------------------------- streaks */

/** Days are UTC so that every player shares one daily challenge. */
export const utcDate = (ms: number) => new Date(ms).toISOString().slice(0, 10);
export const addDays = (date: string, n: number) =>
  utcDate(Date.parse(`${date}T00:00:00Z`) + n * 86_400_000);

export function bumpStreak(
  p: Pick<Profile, "currentStreak" | "bestStreak" | "lastActiveDate">,
  today: string,
) {
  if (p.lastActiveDate === today) {
    return { currentStreak: p.currentStreak, bestStreak: p.bestStreak, lastActiveDate: today };
  }
  const currentStreak = p.lastActiveDate === addDays(today, -1) ? p.currentStreak + 1 : 1;
  return {
    currentStreak,
    bestStreak: Math.max(p.bestStreak, currentStreak),
    lastActiveDate: today,
  };
}

/** A streak survives until the end of the day after the last activity. */
export function liveStreak(p: Pick<Profile, "currentStreak" | "lastActiveDate">, today: string) {
  if (!p.lastActiveDate) return 0;
  return p.lastActiveDate === today || p.lastActiveDate === addDays(today, -1)
    ? p.currentStreak
    : 0;
}

/* -------------------------------------------------------- achievements */

export interface AchievementProgress {
  id: AchievementId;
  name: string;
  condition: string;
  icon: string;
  target: number;
  progress: number;
  unlockedAt: number | null;
}

export function achievementProgress(args: {
  sessions: QuizSession[];
  mastery: ConceptMastery[];
  bestStreak: number;
  battleWins: number;
  unlocked: UserAchievement[];
}): AchievementProgress[] {
  const done = args.sessions.filter((s) => s.status === "completed");
  const isPerfect = (s: QuizSession) =>
    s.length >= 5 && s.answers.length === s.length && s.answers.every((a) => a.correct);
  const fastest = done.reduce(
    (max, s) => Math.max(max, s.answers.filter((a) => a.correct && a.responseMs < 5000).length),
    0,
  );
  const masteredByTopic = new Map<string, number>();
  for (const m of args.mastery) {
    if (m.score >= ADAPTIVE.masteredAt)
      masteredByTopic.set(m.topic, (masteredByTopic.get(m.topic) ?? 0) + 1);
  }
  const value: Record<AchievementId, number> = {
    "first-quiz": done.length,
    "perfect-score": done.filter(isPerfect).length,
    "streak-3": args.bestStreak,
    "streak-5": args.bestStreak,
    "streak-10": args.bestStreak,
    "battle-champion": args.battleWins,
    "rapid-thinker": fastest,
    "topic-master": Math.max(0, ...masteredByTopic.values()),
  };
  const unlockedAt = new Map(args.unlocked.map((u) => [u.achievementId, u.unlockedAt]));
  return ACHIEVEMENTS.map((a) => ({
    ...a,
    progress: Math.min(a.target, value[a.id]),
    unlockedAt: unlockedAt.get(a.id) ?? null,
  }));
}
