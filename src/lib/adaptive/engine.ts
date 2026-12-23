import { ADAPTIVE } from "@/constants/config";
import {
  DIFFICULTIES,
  type ConceptMastery,
  type Difficulty,
  type EngineEvent,
  type EngineState,
  type PickReason,
  type Question,
} from "@/types";

/**
 * The adaptive engine. Pure and deterministic: the same history always produces
 * the same mastery, difficulty and next question. No AI call is involved.
 * The maths is documented in docs/ADAPTIVE_ENGINE.md.
 */

export interface Outcome {
  concept: string;
  topic: string;
  difficulty: Difficulty;
  correct: boolean;
  hintUsed: boolean;
  responseMs: number;
}

export const levelIndex = (d: Difficulty) => DIFFICULTIES.indexOf(d);
const clampLevel = (i: number): Difficulty =>
  DIFFICULTIES[Math.max(0, Math.min(DIFFICULTIES.length - 1, i))];
const round1 = (n: number) => Math.round(n * 10) / 10;

export const conceptKey = (topic: string, concept: string) =>
  `${topic.trim().toLowerCase()}::${concept.trim().toLowerCase()}`;

export type MasteryMap = Map<string, ConceptMastery>;
export const toMasteryMap = (rows: ConceptMastery[]): MasteryMap =>
  new Map(rows.map((r) => [conceptKey(r.topic, r.concept), r]));

/* ------------------------------------------------------------- mastery */

/**
 * Correct: score moves a fraction of the way towards the level's ceiling.
 * Wrong:   score moves a fraction of the way towards the level's floor.
 * A correct easy answer can never prove more than its ceiling, and missing a
 * hard question can never cost more than its floor allows.
 */
export function nextMasteryScore(score: number, o: Omit<Outcome, "concept" | "topic">): number {
  if (o.correct) {
    const gap = Math.max(0, ADAPTIVE.ceiling[o.difficulty] - score);
    let rate: number = o.hintUsed ? ADAPTIVE.assistedGainRate : ADAPTIVE.gainRate;
    if (o.responseMs > 2 * ADAPTIVE.expectedMs[o.difficulty]) rate *= ADAPTIVE.slowFactor;
    return round1(Math.min(100, score + gap * rate));
  }
  const gap = Math.max(0, score - ADAPTIVE.floor[o.difficulty]);
  return round1(Math.max(0, score - gap * ADAPTIVE.lossRate));
}

export function applyMastery(
  prev: ConceptMastery | undefined,
  o: Outcome,
  now: number,
): ConceptMastery {
  const base: ConceptMastery = prev ?? {
    topic: o.topic,
    concept: o.concept,
    score: 0,
    attempts: 0,
    correct: 0,
    assisted: 0,
    totalMs: 0,
    lastPracticedAt: now,
  };
  return {
    ...base,
    score: nextMasteryScore(base.score, o),
    attempts: base.attempts + 1,
    correct: base.correct + (o.correct ? 1 : 0),
    assisted: base.assisted + (o.hintUsed ? 1 : 0),
    totalMs: base.totalMs + o.responseMs,
    lastPracticedAt: now,
  };
}

/* ---------------------------------------------------------- difficulty */

export function initialEngineState(difficulty: Difficulty): EngineState {
  return {
    difficulty,
    correctStreak: 0,
    wrongStreak: 0,
    reinforce: [],
    reachedExpert: difficulty === "expert",
  };
}

/** Opening level: the learner's average mastery over the concepts in this pool. */
export function startingDifficulty(pool: Question[], mastery: MasteryMap): Difficulty {
  const seen = new Set<string>();
  const scores: number[] = [];
  for (const q of pool) {
    const k = conceptKey(q.topic, q.concept);
    if (seen.has(k)) continue;
    seen.add(k);
    const m = mastery.get(k);
    if (m && m.attempts > 0) scores.push(m.score);
  }
  if (scores.length === 0) return "intermediate";
  const avg = scores.reduce((a, b) => a + b, 0) / scores.length;
  if (avg < 25) return "beginner";
  if (avg < ADAPTIVE.strongAt) return "intermediate";
  return "advanced";
}

/**
 * Three unassisted correct answers in a row raise the level; two misses in a
 * row lower it. A hint-assisted correct answer breaks a losing run but does not
 * count towards a level-up. Counters reset whenever the level is evaluated up
 * or down, so each move has to be earned again.
 */
export function advance(
  state: EngineState,
  o: Outcome,
  adaptive: boolean,
): { state: EngineState; events: EngineEvent[] } {
  const next: EngineState = { ...state, reinforce: [...state.reinforce] };
  const events: EngineEvent[] = [];
  const key = o.concept;

  if (o.correct) {
    next.wrongStreak = 0;
    if (!o.hintUsed) next.correctStreak += 1;
    next.reinforce = next.reinforce.filter((c) => c !== key);
  } else {
    next.correctStreak = 0;
    next.wrongStreak += 1;
    if (!next.reinforce.includes(key)) next.reinforce.push(key);
  }

  if (!adaptive) return { state: next, events };

  const level = levelIndex(state.difficulty);
  if (next.correctStreak >= ADAPTIVE.correctToLevelUp) {
    next.correctStreak = 0;
    if (level < DIFFICULTIES.length - 1) {
      next.difficulty = clampLevel(level + 1);
      if (next.difficulty === "expert" && !state.reachedExpert) {
        next.reachedExpert = true;
        events.push({ kind: "challenge_unlocked", message: "New challenge unlocked" });
      } else {
        events.push({ kind: "difficulty_up", message: "Difficulty increased" });
      }
    }
  } else if (next.wrongStreak >= ADAPTIVE.wrongToLevelDown) {
    next.wrongStreak = 0;
    if (level > 0) {
      next.difficulty = clampLevel(level - 1);
      events.push({ kind: "difficulty_down", message: "Easing back a level" });
    }
  }
  if (!o.correct) events.push({ kind: "reinforce", message: "Let's reinforce this concept" });
  return { state: next, events };
}

/* ----------------------------------------------------- next question */

/**
 * Lowest cost wins. The weights are ordered so that, in general:
 * reinforcement of a missed concept > matching the target level > weak concepts
 * > variety. The pool is stored in a fixed order with unseen questions first, and
 * a small position cost favours them, so repeat sessions get fresh questions
 * while the choice stays reproducible.
 */
export function selectNext(args: {
  pool: Question[];
  askedIds: Set<string>;
  recentConcepts: string[];
  state: EngineState;
  mastery: MasteryMap;
  focusConcept?: string | null;
}): { question: Question; reason: PickReason } | null {
  const { pool, askedIds, recentConcepts, state, mastery, focusConcept } = args;
  const last = recentConcepts.at(-1);
  const target = levelIndex(state.difficulty);
  const timesSeen = (c: string) => recentConcepts.filter((x) => x === c).length;
  const masteryOf = (q: Question) => mastery.get(conceptKey(q.topic, q.concept));

  let best: { q: Question; cost: number } | null = null;
  for (const [i, q] of pool.entries()) {
    if (askedIds.has(q.id)) continue;
    const distance = Math.abs(levelIndex(q.difficulty) - target);
    const m = masteryOf(q);
    let cost = distance * 10 + (i / pool.length) * 4;
    cost += (m?.score ?? 50) * 0.06;
    cost += timesSeen(q.concept) * 3;
    if (q.concept === last) cost += 6;
    // A missed concept comes back after at least one other question.
    if (state.reinforce.includes(q.concept) && q.concept !== last) cost -= 14;
    if (focusConcept && q.concept === focusConcept) cost -= 24;
    if (!best || cost < best.cost) best = { q, cost };
  }
  if (!best) return null;

  const q = best.q;
  const m = masteryOf(q);
  let kind: PickReason["kind"] = "level";
  if (recentConcepts.length === 0) kind = "opening";
  else if (state.reinforce.includes(q.concept)) kind = "reinforce";
  else if (focusConcept && q.concept === focusConcept) kind = "focus";
  else if (m && m.attempts > 0 && m.score < ADAPTIVE.weakBelow) kind = "weakest";
  return { question: q, reason: { kind, concept: q.concept, target: state.difficulty } };
}

export type MasteryBand = "unmeasured" | "weak" | "developing" | "strong" | "mastered";
export function masteryBand(m: Pick<ConceptMastery, "score" | "attempts"> | undefined): MasteryBand {
  if (!m || m.attempts === 0) return "unmeasured";
  if (m.score >= ADAPTIVE.masteredAt) return "mastered";
  if (m.score >= ADAPTIVE.strongAt) return "strong";
  if (m.score >= ADAPTIVE.weakBelow) return "developing";
  return "weak";
}
