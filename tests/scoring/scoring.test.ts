import { describe, expect, it } from "vitest";
import { LEVELS } from "@/constants/config";
import { achievementProgress, battlePoints, bumpStreak, levelForXp, liveStreak, quizPoints } from "@/lib/scoring/scoring";

describe("points", () => {
  it("gives 100 for a correct quiz answer and never goes negative", () => {
    expect([quizPoints(true), quizPoints(false)]).toEqual([100, 0]);
  });
  it("adds a linear time bonus and a capped streak bonus in battles", () => {
    const at = (responseMs: number, streak = 1) => battlePoints({ correct: true, responseMs, limitMs: 10_000, streak });
    expect(at(0).total).toBe(150);
    expect(at(5000).total).toBe(125);
    expect(at(10_000).total).toBe(100);
    expect(at(99_999).timeBonus).toBe(0);
    expect([2, 3, 6, 20].map((s) => at(10_000, s).streakBonus)).toEqual([10, 20, 50, 50]);
    expect(battlePoints({ correct: false, responseMs: 0, limitMs: 10_000, streak: 5 }).total).toBe(0);
  });
});

describe("levels", () => {
  it("changes exactly at each threshold", () => {
    for (const l of LEVELS) {
      expect(levelForXp(l.xp).level).toBe(l.level);
      if (l.xp > 0) expect(levelForXp(l.xp - 1).level).toBe(l.level - 1);
    }
    expect(levelForXp(1_000_000)).toMatchObject({ name: "Quiz Legend", nextAt: null, progress: 1 });
  });
});

describe("streaks", () => {
  const at = (lastActiveDate: string | null, currentStreak = 3) => ({ currentStreak, bestStreak: 4, lastActiveDate });
  it("extends on consecutive days, holds within a day and restarts after a gap", () => {
    expect(bumpStreak(at("2026-02-28"), "2026-03-01").currentStreak).toBe(4);
    expect(bumpStreak(at("2026-03-01"), "2026-03-01").currentStreak).toBe(3);
    expect(bumpStreak(at("2026-02-26"), "2026-03-01")).toMatchObject({ currentStreak: 1, bestStreak: 4 });
    expect(bumpStreak(at(null, 0), "2026-03-01").currentStreak).toBe(1);
  });
  it("shows zero once a day has been missed", () => {
    expect(liveStreak(at("2026-02-28"), "2026-03-01")).toBe(3);
    expect(liveStreak(at("2026-02-27"), "2026-03-01")).toBe(0);
  });
});

describe("achievements", () => {
  it("caps progress at the target and keeps unlock times", () => {
    const list = achievementProgress({ sessions: [], mastery: [], bestStreak: 4, battleWins: 9, unlocked: [{ achievementId: "streak-3", unlockedAt: 7 }] });
    const get = (id: string) => list.find((a) => a.id === id)!;
    expect(get("streak-3")).toMatchObject({ progress: 3, unlockedAt: 7 });
    expect(get("streak-5")).toMatchObject({ progress: 4, unlockedAt: null });
    expect(get("battle-champion").progress).toBe(1);
  });
});
