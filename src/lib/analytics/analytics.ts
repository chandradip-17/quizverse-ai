import { BANK_TOPICS } from "@/constants/bank";
import { ADAPTIVE, DIFFICULTY_LABEL } from "@/constants/config";
import { masteryBand, type MasteryBand } from "@/lib/adaptive/engine";
import { addDays, utcDate } from "@/lib/scoring/scoring";
import {
  DIFFICULTIES,
  type ConceptMastery,
  type Difficulty,
  type QuizMode,
  type QuizSession,
  type SessionAnswer,
} from "@/types";

/** Turns stored answers into insight. Pure, so every number on screen is traceable to a row. */

const pct = (n: number, d: number) => (d === 0 ? null : Math.round((n / d) * 100));
const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);

/** Answers inside an unfinished exam are still secret, so they never reach analytics. */
export const visibleSessions = (sessions: QuizSession[]) =>
  sessions.filter((s) => s.status === "completed" || s.mode !== "exam");

export interface SessionSummary {
  id: string;
  quizId: string;
  title: string;
  topic: string;
  mode: QuizMode;
  status: "active" | "completed";
  length: number;
  answered: number;
  correct: number | null;
  score: number | null;
  startedAt: number;
  isSample: boolean;
}

export const summariseSession = (s: QuizSession): SessionSummary => {
  const hidden = s.status === "active" && s.mode === "exam";
  return {
    id: s.id,
    quizId: s.quizId,
    title: s.title,
    topic: s.topic,
    mode: s.mode,
    status: s.status,
    length: s.length,
    answered: s.answers.length,
    correct: hidden ? null : s.answers.filter((a) => a.correct).length,
    score: hidden ? null : s.score,
    startedAt: s.startedAt,
    isSample: s.isSample,
  };
};

export interface ConceptStat {
  topic: string;
  concept: string;
  score: number;
  attempts: number;
  accuracy: number;
  assisted: number;
  avgMs: number;
  lastPracticedAt: number;
  band: MasteryBand;
}

export interface Recommendation {
  id: string;
  title: string;
  reason: string;
  topic: string;
  concept: string | null;
  kind: "weak" | "slipping" | "stale" | "stretch" | "explore";
}

export interface Analytics {
  answered: number;
  correct: number;
  accuracy: number | null;
  avgResponseMs: number | null;
  masteryScore: number | null;
  completedSessions: number;
  assistedAnswers: number;
  answeredToday: number;
  timeline: { date: string; answered: number; correct: number; accuracy: number | null }[];
  topics: { topic: string; answered: number; accuracy: number; mastery: number; concepts: number }[];
  difficulties: { difficulty: Difficulty; answered: number; correct: number; accuracy: number | null }[];
  concepts: ConceptStat[];
  strongest: ConceptStat[];
  weakest: ConceptStat[];
  recommendations: Recommendation[];
  recent: SessionSummary[];
}

export function buildAnalytics(
  allSessions: QuizSession[],
  mastery: ConceptMastery[],
  now: number,
  days = 14,
): Analytics {
  const sessions = visibleSessions(allSessions);
  const answers = sessions.flatMap((s) => s.answers).sort((a, b) => a.answeredAt - b.answeredAt);
  const correct = answers.filter((a) => a.correct).length;
  const today = utcDate(now);

  const byDate = new Map<string, SessionAnswer[]>();
  for (const a of answers) {
    const d = utcDate(a.answeredAt);
    byDate.set(d, [...(byDate.get(d) ?? []), a]);
  }
  const timeline = Array.from({ length: days }, (_, i) => {
    const date = addDays(today, i - days + 1);
    const list = byDate.get(date) ?? [];
    const right = list.filter((a) => a.correct).length;
    return { date, answered: list.length, correct: right, accuracy: pct(right, list.length) };
  });

  const concepts = mastery
    .filter((m) => m.attempts > 0)
    .map((m): ConceptStat => ({
      topic: m.topic,
      concept: m.concept,
      score: Math.round(m.score),
      attempts: m.attempts,
      accuracy: pct(m.correct, m.attempts) ?? 0,
      assisted: m.assisted,
      avgMs: m.totalMs / m.attempts,
      lastPracticedAt: m.lastPracticedAt,
      band: masteryBand(m),
    }))
    .sort((a, b) => b.score - a.score || a.concept.localeCompare(b.concept));

  const topicNames = [...new Set(answers.map((a) => a.topic))];
  const topics = topicNames
    .map((topic) => {
      const list = answers.filter((a) => a.topic === topic);
      const own = concepts.filter((c) => c.topic === topic);
      return {
        topic,
        answered: list.length,
        accuracy: pct(list.filter((a) => a.correct).length, list.length) ?? 0,
        mastery: Math.round(mean(own.map((c) => c.score)) ?? 0),
        concepts: own.length,
      };
    })
    .sort((a, b) => b.mastery - a.mastery);

  const difficulties = DIFFICULTIES.map((difficulty) => {
    const list = answers.filter((a) => a.difficulty === difficulty);
    const right = list.filter((a) => a.correct).length;
    return { difficulty, answered: list.length, correct: right, accuracy: pct(right, list.length) };
  });

  const avgMastery = mean(concepts.map((c) => c.score));
  return {
    answered: answers.length,
    correct,
    accuracy: pct(correct, answers.length),
    avgResponseMs: mean(answers.map((a) => a.responseMs)),
    masteryScore: avgMastery === null ? null : Math.round(avgMastery),
    completedSessions: sessions.filter((s) => s.status === "completed").length,
    assistedAnswers: answers.filter((a) => a.hintUsed).length,
    answeredToday: byDate.get(today)?.length ?? 0,
    timeline,
    topics,
    difficulties,
    concepts,
    strongest: concepts.filter((c) => c.score >= ADAPTIVE.weakBelow).slice(0, 5),
    weakest: [...concepts].reverse().filter((c) => c.score < ADAPTIVE.strongAt).slice(0, 5),
    recommendations: recommend(concepts, answers, now),
    recent: [...allSessions].sort((a, b) => b.startedAt - a.startedAt).slice(0, 8).map(summariseSession),
  };
}

const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;

/** Each reason quotes the numbers that triggered it. */
export function recommend(concepts: ConceptStat[], answers: SessionAnswer[], now: number): Recommendation[] {
  const out: Recommendation[] = [];
  const add = (r: Recommendation) => {
    if (!out.some((x) => x.topic === r.topic && x.concept === r.concept)) out.push(r);
  };
  const history = (c: ConceptStat) =>
    answers.filter((a) => a.topic === c.topic && a.concept === c.concept);

  const weak = concepts
    .filter((c) => c.score < ADAPTIVE.weakBelow)
    .sort((a, b) => a.accuracy - b.accuracy || a.score - b.score);
  for (const c of weak.slice(0, 2)) {
    const missed = c.attempts - Math.round((c.accuracy / 100) * c.attempts);
    const sibling = concepts.find((x) => x.topic === c.topic && x.score >= 50 && x.concept !== c.concept);
    add({
      id: `weak:${c.topic}:${c.concept}`,
      kind: "weak",
      topic: c.topic,
      concept: c.concept,
      title: `Strengthen ${c.concept}`,
      reason:
        missed > 0
          ? `You missed ${missed} of ${plural(c.attempts, "question")}, and mastery is ${c.score}.${sibling ? ` ${sibling.concept} is already at ${sibling.score}, so this is what holds ${c.topic} back.` : ""}`
          : `Mastery is ${c.score} after ${plural(c.attempts, "question")}. Harder questions will show what you can really do.`,
    });
  }

  for (const c of concepts) {
    const h = history(c);
    if (h.length < 3) continue;
    const drop = h[h.length - 3].masteryAfter - h[h.length - 1].masteryAfter;
    if (drop >= 8) {
      add({
        id: `slip:${c.topic}:${c.concept}`,
        kind: "slipping",
        topic: c.topic,
        concept: c.concept,
        title: `Steady ${c.concept}`,
        reason: `Mastery fell ${Math.round(drop)} points over your last two answers.`,
      });
      break;
    }
  }

  const stale = concepts
    .filter((c) => c.score >= ADAPTIVE.weakBelow && now - c.lastPracticedAt > 5 * 86_400_000)
    .sort((a, b) => a.lastPracticedAt - b.lastPracticedAt)[0];
  if (stale) {
    add({
      id: `stale:${stale.topic}:${stale.concept}`,
      kind: "stale",
      topic: stale.topic,
      concept: stale.concept,
      title: `Refresh ${stale.concept}`,
      reason: `Last practiced ${Math.floor((now - stale.lastPracticedAt) / 86_400_000)} days ago at mastery ${stale.score}. A short review helps it stick.`,
    });
  }

  const stretch = concepts.find((c) => c.score >= ADAPTIVE.weakBelow && c.score < ADAPTIVE.masteredAt && c.accuracy >= 70);
  if (stretch) {
    add({
      id: `stretch:${stretch.topic}:${stretch.concept}`,
      kind: "stretch",
      topic: stretch.topic,
      concept: stretch.concept,
      title: `Push ${stretch.concept} to mastery`,
      reason: `${stretch.accuracy}% correct so far with mastery at ${stretch.score}. ${DIFFICULTY_LABEL.expert} questions can take it past ${ADAPTIVE.masteredAt}.`,
    });
  }
  return out.slice(0, 4);
}

/** Starting points for someone with no history. These make no claim about performance. */
export function starterTopics(preferred: string[]): Recommendation[] {
  const ranked = [...BANK_TOPICS].sort(
    (a, b) => Number(preferred.includes(b.topic)) - Number(preferred.includes(a.topic)),
  );
  return ranked.slice(0, 3).map((t) => ({
    id: `start:${t.slug}`,
    kind: "explore",
    topic: t.topic,
    concept: null,
    title: t.topic,
    reason: preferred.includes(t.topic) ? `You listed this as a favorite topic. ${t.blurb}.` : `${t.blurb}.`,
  }));
}
