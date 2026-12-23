import { describe, expect, it } from "vitest";
import {
  advance, applyMastery, conceptKey, initialEngineState, nextMasteryScore, selectNext, startingDifficulty, toMasteryMap,
  type Outcome,
} from "@/lib/adaptive/engine";
import { DIFFICULTIES, type EngineState, type Question } from "@/types";
import { question, quiz, T0 } from "../helpers/fixtures";

const outcome = (over: Partial<Outcome> = {}): Outcome => ({
  topic: "Maths", concept: "Addition", difficulty: "intermediate", correct: true, hintUsed: false, responseMs: 5000, ...over,
});
const run = (start: EngineState, steps: Partial<Outcome>[], adaptive = true) =>
  steps.reduce((acc, s) => {
    const r = advance(acc.state, outcome(s), adaptive);
    return { state: r.state, events: [...acc.events, ...r.events.map((e) => e.kind)] };
  }, { state: start, events: [] as string[] });

describe("difficulty", () => {
  it("rises after exactly three correct answers in a row", () => {
    const two = run(initialEngineState("beginner"), [{}, {}]);
    expect(two.state.difficulty).toBe("beginner");
    const three = run(initialEngineState("beginner"), [{}, {}, {}]);
    expect(three.state.difficulty).toBe("intermediate");
    expect(three.events).toContain("difficulty_up");
    expect(three.state.correctStreak).toBe(0);
  });
  it("falls after exactly two misses in a row", () => {
    expect(run(initialEngineState("advanced"), [{ correct: false }]).state.difficulty).toBe("advanced");
    expect(run(initialEngineState("advanced"), [{ correct: false }, { correct: false }]).state.difficulty).toBe("intermediate");
  });
  it("needs consecutive answers: a miss resets the run", () => {
    expect(run(initialEngineState("beginner"), [{}, {}, { correct: false }, {}, {}]).state.difficulty).toBe("beginner");
  });
  it("stays inside its bounds", () => {
    expect(run(initialEngineState("expert"), Array(9).fill({})).state.difficulty).toBe("expert");
    expect(run(initialEngineState("beginner"), Array(9).fill({ correct: false })).state.difficulty).toBe("beginner");
  });
  it("does not count hint-assisted answers towards a level-up", () => {
    expect(run(initialEngineState("beginner"), Array(6).fill({ hintUsed: true })).state.difficulty).toBe("beginner");
  });
  it("announces the expert level once", () => {
    const r = run(initialEngineState("advanced"), [{}, {}, {}, { correct: false }, { correct: false }, {}, {}, {}]);
    expect(r.events.filter((e) => e === "challenge_unlocked")).toHaveLength(1);
    expect(r.state.difficulty).toBe("expert");
  });
  it("never moves outside adaptive mode", () => {
    expect(run(initialEngineState("beginner"), Array(5).fill({}), false).state.difficulty).toBe("beginner");
  });
});

describe("mastery", () => {
  it("follows the documented formula", () => {
    const base = { difficulty: "intermediate" as const, correct: true, hintUsed: false, responseMs: 5000 };
    expect(nextMasteryScore(0, base)).toBe(22.8); // 0.35 * 65, rounded to one decimal
    expect(nextMasteryScore(0, { ...base, hintUsed: true })).toBe(9.8); // 0.15 * 65
    expect(nextMasteryScore(0, { ...base, responseMs: 60_000 })).toBe(18.2); // 0.35 * 0.8 * 65
    expect(nextMasteryScore(60, { ...base, correct: false })).toBe(45); // 60 - 0.3 * (60 - 10)
  });
  it("never lets easy questions prove more than their ceiling, or lowers a score for a correct answer", () => {
    let s = 0;
    for (let i = 0; i < 100; i++) s = nextMasteryScore(s, { difficulty: "beginner", correct: true, hintUsed: false, responseMs: 1 });
    expect(s).toBeLessThanOrEqual(40);
    expect(nextMasteryScore(90, { difficulty: "beginner", correct: true, hintUsed: false, responseMs: 1 })).toBe(90);
  });
  it("never raises a score for a miss", () => {
    expect(nextMasteryScore(20, { difficulty: "expert", correct: false, hintUsed: false, responseMs: 1 })).toBe(20);
  });
  it("stays within 0 to 100 for every sequence", () => {
    let s = 0;
    for (let i = 0; i < 2000; i++) {
      s = nextMasteryScore(s, { difficulty: DIFFICULTIES[(i * 7) % 4], correct: (i * 13) % 5 < 3, hintUsed: i % 3 === 0, responseMs: (i * 997) % 100_000 });
      expect(s).toBeGreaterThanOrEqual(0);
      expect(s).toBeLessThanOrEqual(100);
    }
  });
  it("records assisted answers separately", () => {
    const m = applyMastery(applyMastery(undefined, outcome(), T0), outcome({ hintUsed: true, correct: false }), T0 + 1);
    expect(m).toMatchObject({ attempts: 2, correct: 1, assisted: 1, totalMs: 10_000, lastPracticedAt: T0 + 1 });
  });
});

describe("next question", () => {
  const pool = quiz("x").questions;
  const pick = (state: Partial<EngineState>, asked: Question[] = [], extra = {}) =>
    selectNext({
      pool, askedIds: new Set(asked.map((q) => q.id)), recentConcepts: asked.map((q) => q.concept),
      state: { ...initialEngineState("intermediate"), ...state }, mastery: new Map(), ...extra,
    })!;

  it("matches the target level", () => {
    for (const d of DIFFICULTIES) expect(pick({ difficulty: d }).question.difficulty).toBe(d);
  });
  it("brings a missed concept back with a different question, after a gap", () => {
    const missed = pool.find((q) => q.concept === "Indexing" && q.difficulty === "intermediate")!;
    const second = pick({ reinforce: ["Indexing"] }, [missed]);
    expect(second.question.concept).not.toBe("Indexing");
    const third = pick({ reinforce: ["Indexing"] }, [missed, second.question]);
    expect(third.question.concept).toBe("Indexing");
    expect(third.question.id).not.toBe(missed.id);
    expect(third.reason.kind).toBe("reinforce");
  });
  it("prefers the weaker of two measured concepts", () => {
    const two = [question({ id: "a", concept: "Strong" }), question({ id: "b", concept: "Weak" })];
    const row = (concept: string, score: number) => ({ topic: "Maths", concept, score, attempts: 3, correct: 1, assisted: 0, totalMs: 0, lastPracticedAt: T0 });
    const r = selectNext({ pool: two, askedIds: new Set(), recentConcepts: ["Other"], state: initialEngineState("intermediate"), mastery: toMasteryMap([row("Strong", 85), row("Weak", 10)]) })!;
    expect(r.question.id).toBe("b");
    expect(r.reason.kind).toBe("weakest");
  });
  it("is deterministic, never repeats, and ends when the pool is empty", () => {
    const walk = () => {
      const asked: Question[] = [];
      for (;;) {
        const n = selectNext({ pool, askedIds: new Set(asked.map((q) => q.id)), recentConcepts: asked.map((q) => q.concept), state: initialEngineState("beginner"), mastery: new Map() });
        if (!n) return asked.map((q) => q.id);
        asked.push(n.question);
      }
    };
    const ids = walk();
    expect(new Set(ids).size).toBe(pool.length);
    expect(walk()).toEqual(ids);
  });
  it("opens at a level that fits past mastery", () => {
    const at = (score: number) => startingDifficulty(pool, new Map([[conceptKey("Database Systems", "Indexing"), { topic: "Database Systems", concept: "Indexing", score, attempts: 2, correct: 1, assisted: 0, totalMs: 0, lastPracticedAt: T0 }]]));
    expect([startingDifficulty(pool, new Map()), at(10), at(50), at(70)]).toEqual(["intermediate", "beginner", "intermediate", "advanced"]);
  });
});
