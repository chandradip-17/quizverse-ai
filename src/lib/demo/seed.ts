import { randomUUID } from "node:crypto";
import { toMasteryMap } from "@/lib/adaptive/engine";
import type { Store } from "@/lib/database/store";
import { buildFromBank } from "@/lib/quiz/bank";
import { answerCurrent, createSession, serveNext } from "@/lib/quiz/session";
import { seeded } from "@/lib/random";
import { bumpStreak, utcDate } from "@/lib/scoring/scoring";
import { sessionXpEvents, unlockEarned } from "@/services/sessions";
import type { ConceptMastery, Quiz, QuizDifficulty, QuizMode, QuizSession, XpEvent } from "@/types";

/**
 * Sample history for the judge demo. Nothing here is a hand-written statistic:
 * a scripted learner plays real quizzes through the real engine with backdated
 * timestamps, and every chart is computed from the result. Rows are flagged
 * `isSample` and the UI labels them.
 */
const SKILL: Record<string, number> = {
  Normalization: 0.86, Indexing: 0.2, Transactions: 0.66, "SQL queries": 0.88,
  "Learning paradigms": 0.92, "Neural networks": 0.55, "Model evaluation": 0.62, "Language models": 0.85,
  "Forces and motion": 0.8, "Energy and heat": 0.7, "Waves and light": 0.35, Electricity: 0.75,
};

const PLAN: { daysAgo: number; topic: string; difficulty: QuizDifficulty; mode: QuizMode; count: number }[] = [
  { daysAgo: 12, topic: "Physics", difficulty: "beginner", mode: "practice", count: 5 },
  { daysAgo: 10, topic: "Database Systems", difficulty: "adaptive", mode: "adaptive", count: 8 },
  { daysAgo: 8, topic: "Artificial Intelligence", difficulty: "intermediate", mode: "practice", count: 5 },
  { daysAgo: 6, topic: "Physics", difficulty: "adaptive", mode: "adaptive", count: 8 },
  { daysAgo: 4, topic: "Database Systems", difficulty: "intermediate", mode: "exam", count: 5 },
  { daysAgo: 3, topic: "Artificial Intelligence", difficulty: "adaptive", mode: "adaptive", count: 10 },
  { daysAgo: 2, topic: "Database Systems", difficulty: "adaptive", mode: "adaptive", count: 10 },
  { daysAgo: 1, topic: "Artificial Intelligence", difficulty: "adaptive", mode: "adaptive", count: 8 },
];

export async function seedSampleHistory(store: Store, userId: string, now: number) {
  const rand = seeded("quizverse-sample-learner");
  let mastery: ConceptMastery[] = [];
  let streak = { currentStreak: 0, bestStreak: 0, lastActiveDate: null as string | null };
  const quizzes: Quiz[] = [];
  const sessions: QuizSession[] = [];
  const xp: XpEvent[] = [];

  for (const [i, p] of PLAN.entries()) {
    let clock = now - p.daysAgo * 86_400_000 - 3 * 3_600_000;
    const bank = buildFromBank({
      topic: p.topic, category: "", difficulty: p.difficulty, count: p.count, format: "multiple_choice", seed: `sample-${i}`,
    });
    const quiz: Quiz = {
      id: randomUUID(), ownerId: userId, title: `${bank.topic} quiz`, topic: bank.topic, category: bank.category,
      difficulty: p.difficulty, format: "multiple_choice", language: "English", timeLimit: null, length: bank.length,
      focusConcept: null, source: "bank", saved: i === PLAN.length - 2, dailyDate: null, createdAt: clock, questions: bank.questions,
    };
    let map = toMasteryMap(mastery);
    let s = createSession({ id: randomUUID(), userId, quiz, mode: p.mode, timed: false, mastery: map, now: clock, isSample: true });
    while (s.answers.length < s.length) {
      s = serveNext(s, quiz, map, clock);
      const q = quiz.questions.find((x) => x.id === s.currentQuestionId)!;
      const ease = { beginner: 0.12, intermediate: 0, advanced: -0.12, expert: -0.25 }[q.difficulty];
      const right = rand() < (SKILL[q.concept] ?? 0.6) + ease;
      if (!right && rand() < 0.3) s = { ...s, currentHintUsed: true };
      clock += 6_000 + Math.round(rand() * 16_000);
      const wrong = (q.correctAnswerIndex + 1 + Math.floor(rand() * 3)) % 4;
      const out = answerCurrent(s, quiz, map, { questionId: q.id, selectedIndex: right ? q.correctAnswerIndex : wrong }, clock);
      s = out.session;
      mastery = [...mastery.filter((m) => m.concept !== out.mastery.concept || m.topic !== out.mastery.topic), out.mastery];
      map = toMasteryMap(mastery);
      clock += 5_000;
    }
    const events = sessionXpEvents(s, clock);
    xp.push(...events);
    quizzes.push(quiz);
    sessions.push({
      ...s, status: "completed", completedAt: clock, currentQuestionId: null,
      xpAwarded: events.reduce((n, e) => n + e.amount, 0),
    });
    streak = { ...streak, ...bumpStreak(streak, utcDate(clock)) };
  }

  await Promise.all(quizzes.map((q) => store.saveQuiz(q)));
  await Promise.all(sessions.map((s, i) => store.commitSession(s, null, i === sessions.length - 1 ? mastery : [])));
  await store.awardXp(userId, xp);
  await store.saveStreak(userId, streak);
  await unlockEarned(store, userId, sessions.at(-1)!.completedAt!);
  await store.updateProfile(userId, { hasSampleData: true });
}
