import "server-only";
import { randomUUID } from "node:crypto";
import { ACHIEVEMENTS, XP } from "@/constants/config";
import { applyMastery, conceptKey, toMasteryMap, type MasteryMap } from "@/lib/adaptive/engine";
import { getStore } from "@/lib/database";
import type { Store } from "@/lib/database/store";
import { AppError } from "@/lib/errors";
import { answerCurrent, createSession, isExpired, serveNext } from "@/lib/quiz/session";
import { achievementProgress, bumpStreak, utcDate } from "@/lib/scoring/scoring";
import type {
  ConceptMastery,
  Difficulty,
  EngineEvent,
  PickReason,
  Profile,
  PublicQuestion,
  Question,
  Quiz,
  QuizMode,
  QuizSession,
  SessionAnswer,
  XpEvent,
} from "@/types";
import { getOwnQuiz } from "./quizzes";

/* ---------------------------------------------------- what leaves here */

export interface SessionView {
  id: string;
  quizId: string;
  title: string;
  topic: string;
  mode: QuizMode;
  status: "active" | "completed";
  length: number;
  answered: number;
  /** Null during an exam: the running score would reveal correctness. */
  score: number | null;
  serverNow: number;
  deadline: number | null;
  limitSeconds: number | null;
  question: PublicQuestion | null;
  hint: string | null;
  /** Adaptive mode only. */
  engine: {
    level: Difficulty;
    correctStreak: number;
    wrongStreak: number;
    pick: PickReason | null;
    trail: { difficulty: Difficulty; correct: boolean }[];
  } | null;
}

export interface Feedback {
  questionId: string;
  correct: boolean;
  timedOut: boolean;
  selectedIndex: number | null;
  correctAnswerIndex: number;
  explanation: string;
  concept: string;
  points: number;
  masteryBefore: number;
  masteryAfter: number;
  events: EngineEvent[];
}

export interface AnswerResult {
  view: SessionView;
  feedback: Feedback | null;
  completed: boolean;
}

const toPublic = (q: Question): PublicQuestion => ({
  id: q.id,
  type: q.type,
  question: q.question,
  options: q.options,
  difficulty: q.difficulty,
  topic: q.topic,
  concept: q.concept,
  hasHint: q.hint !== null,
});

function toView(s: QuizSession, quiz: Quiz, now: number): SessionView {
  const q = quiz.questions.find((x) => x.id === s.currentQuestionId);
  const secret = s.mode === "exam" && s.status === "active";
  return {
    id: s.id,
    quizId: s.quizId,
    title: s.title,
    topic: s.topic,
    mode: s.mode,
    status: s.status,
    length: s.length,
    answered: s.answers.length,
    score: secret ? null : s.score,
    serverNow: now,
    deadline:
      s.expiresAt ??
      (s.perQuestionSeconds && s.currentServedAt ? s.currentServedAt + s.perQuestionSeconds * 1000 : null),
    limitSeconds: s.expiresAt ? Math.round((s.expiresAt - s.startedAt) / 1000) : s.perQuestionSeconds,
    question: q ? toPublic(q) : null,
    hint: q && s.currentHintUsed ? q.hint : null,
    engine:
      s.mode === "adaptive"
        ? {
            level: s.engine.difficulty,
            correctStreak: s.engine.correctStreak,
            wrongStreak: s.engine.wrongStreak,
            pick: s.currentPick,
            trail: s.answers.map((a) => ({ difficulty: a.difficulty, correct: a.correct })),
          }
        : null,
  };
}

const toFeedback = (a: SessionAnswer, q: Question): Feedback => ({
  questionId: a.questionId,
  correct: a.correct,
  timedOut: a.timedOut,
  selectedIndex: a.selectedIndex,
  correctAnswerIndex: q.correctAnswerIndex,
  explanation: q.explanation,
  concept: a.concept,
  points: a.points,
  masteryBefore: a.masteryBefore,
  masteryAfter: a.masteryAfter,
  events: a.events,
});

/* ------------------------------------------------------------- loading */

async function load(user: Profile, id: string) {
  const session = await getStore().getSession(id);
  if (!session || session.userId !== user.id) throw new AppError("not_found", "This session does not exist.");
  const quiz = await getOwnQuiz(user, session.quizId);
  return { session, quiz };
}

/**
 * Exam answers are kept out of the mastery table until the exam ends, because a
 * changing mastery score would give away whether each answer was right. This
 * replays them on top of the stored scores.
 */
function withExamAnswers(base: MasteryMap, s: QuizSession): { map: MasteryMap; touched: ConceptMastery[] } {
  if (s.mode !== "exam" || s.status !== "active") return { map: base, touched: [] };
  const map = new Map(base);
  const touched = new Map<string, ConceptMastery>();
  for (const a of s.answers) {
    const key = conceptKey(a.topic, a.concept);
    const next = applyMastery(map.get(key), a, a.answeredAt);
    map.set(key, next);
    touched.set(key, next);
  }
  return { map, touched: [...touched.values()] };
}

async function masteryFor(session: QuizSession) {
  return withExamAnswers(toMasteryMap(await getStore().getMastery(session.userId)), session);
}

async function commit(session: QuizSession, mastery?: ConceptMastery[]): Promise<QuizSession | null> {
  const ok = await getStore().commitSession(session, session.version, mastery);
  return ok ? { ...session, version: session.version + 1 } : null;
}

const conflict = () => new AppError("conflict", "This quiz moved on in another tab. Reload to continue.");

/* ------------------------------------------------------------- actions */

export async function startSession(
  user: Profile,
  input: { quizId: string; mode: QuizMode; timed: boolean },
  now = Date.now(),
): Promise<SessionView> {
  const store = getStore();
  const quiz = await getOwnQuiz(user, input.quizId);
  const mastery = toMasteryMap(await store.getMastery(user.id));
  const created = createSession({ id: randomUUID(), userId: user.id, quiz, mode: input.mode, timed: input.timed, mastery, now });
  const session = serveNext(created, quiz, mastery, now);
  await store.commitSession(session, null);
  return toView(session, quiz, now);
}

export async function getSession(user: Profile, id: string, now = Date.now()): Promise<SessionView> {
  const { session, quiz } = await load(user, id);
  if (session.status === "active" && isExpired(session, now)) {
    return toView(await complete(user, session, now), quiz, now);
  }
  return toView(session, quiz, now);
}

export async function nextQuestion(user: Profile, id: string, now = Date.now()): Promise<SessionView> {
  const { session, quiz } = await load(user, id);
  const served = serveNext(session, quiz, (await masteryFor(session)).map, now);
  if (served === session) return toView(session, quiz, now);
  const saved = await commit(served);
  if (!saved) throw conflict();
  return toView(saved, quiz, now);
}

export async function useHint(user: Profile, id: string, now = Date.now()): Promise<SessionView> {
  const { session, quiz } = await load(user, id);
  if (session.mode === "exam") throw new AppError("forbidden", "Hints are off in exam mode.");
  if (!session.currentQuestionId) throw new AppError("conflict", "There is no open question.");
  if (session.currentHintUsed) return toView(session, quiz, now);
  const saved = await commit({ ...session, currentHintUsed: true });
  if (!saved) throw conflict();
  return toView(saved, quiz, now);
}

export async function submitAnswer(
  user: Profile,
  id: string,
  input: { questionId: string; selectedIndex: number | null },
  now = Date.now(),
): Promise<AnswerResult> {
  const { session, quiz } = await load(user, id);
  if (session.status === "active" && isExpired(session, now)) {
    return { view: toView(await complete(user, session, now), quiz, now), feedback: null, completed: true };
  }
  const { map } = await masteryFor(session);
  const result = answerCurrent(session, quiz, map, input, now);
  const exam = session.mode === "exam";
  let saved = await commit(result.session, exam ? [] : [result.mastery]);
  if (!saved) throw new AppError("conflict", "You already answered this question.");

  const completed = saved.answers.length >= saved.length;
  if (completed) saved = await complete(user, saved, now);
  else if (exam) {
    // No feedback to read in an exam, so serve the next question straight away.
    const served = serveNext(saved, quiz, map, now);
    saved = (await commit(served)) ?? served;
  }
  const question = quiz.questions.find((q) => q.id === input.questionId)!;
  return {
    view: toView(saved, quiz, now),
    feedback: exam ? null : toFeedback(result.answer, question),
    completed,
  };
}

export async function finishSession(user: Profile, id: string, now = Date.now()): Promise<SessionView> {
  const { session, quiz } = await load(user, id);
  if (session.status === "completed") return toView(session, quiz, now);
  if (session.mode !== "exam" && session.answers.length < session.length) {
    throw new AppError("conflict", "Answer every question to finish this quiz.");
  }
  return toView(await complete(user, session, now), quiz, now);
}

/* ----------------------------------------------------------- finishing */

async function complete(user: Profile, session: QuizSession, now: number): Promise<QuizSession> {
  const { touched } = await masteryFor(session);
  const done: QuizSession = {
    ...session,
    status: "completed",
    completedAt: session.expiresAt ? Math.min(now, session.expiresAt) : now,
    currentQuestionId: null,
    currentServedAt: null,
  };
  const saved = await commit(done, touched);
  if (!saved) {
    const latest = await getStore().getSession(session.id);
    if (latest?.status === "completed") return latest;
    throw conflict();
  }
  return settle(user, saved, now);
}

export function sessionXpEvents(s: QuizSession, now: number): XpEvent[] {
  if (s.answers.length === 0) return [];
  const right = s.answers.filter((a) => a.correct).length;
  const events: XpEvent[] = [
    { key: `session:${s.id}:correct`, kind: "correct_answers", amount: right * XP.correct, createdAt: now },
    { key: `session:${s.id}:complete`, kind: "quiz_complete", amount: XP.quizComplete, createdAt: now },
  ];
  if (s.dailyDate && s.answers.length === s.length) {
    events.push({ key: `daily:${s.dailyDate}`, kind: "daily_challenge", amount: XP.dailyChallenge, createdAt: now });
  }
  return events;
}

/** Pays out a finished session. Every step is idempotent, so running it again is harmless. */
async function settle(user: Profile, session: QuizSession, now: number): Promise<QuizSession> {
  const events = sessionXpEvents(session, now);
  if (events.length === 0) return session;
  const store = getStore();
  const xpAwarded = await store.awardXp(user.id, events);
  const profile = (await store.getProfile(user.id)) ?? user;
  await store.saveStreak(user.id, bumpStreak(profile, utcDate(now)));
  await unlockEarned(store, user.id, now);
  return (await commit({ ...session, xpAwarded })) ?? { ...session, xpAwarded };
}

export async function unlockEarned(store: Store, userId: string, now: number): Promise<string[]> {
  const [sessions, mastery, profile, xp, unlocked] = await Promise.all([
    store.listSessions(userId, 200),
    store.getMastery(userId),
    store.getProfile(userId),
    store.listXpEvents(userId),
    store.listAchievements(userId),
  ]);
  const progress = achievementProgress({
    sessions,
    mastery,
    bestStreak: profile?.bestStreak ?? 0,
    battleWins: xp.filter((e) => e.kind === "battle_win").length,
    unlocked,
  });
  const earned = progress.filter((a) => a.progress >= a.target && a.unlockedAt === null).map((a) => a.id);
  return earned.length ? store.unlockAchievements(userId, earned, now) : [];
}

/* ------------------------------------------------------------- results */

export interface ConceptReport {
  topic: string;
  concept: string;
  answered: number;
  correct: number;
  before: number;
  after: number;
  hints: number;
}

export interface ReviewItem {
  question: PublicQuestion;
  answer: SessionAnswer;
  correctAnswerIndex: number;
  explanation: string;
}

export interface SessionResults {
  id: string;
  quizId: string;
  title: string;
  topic: string;
  mode: QuizMode;
  source: "ai" | "bank";
  isDaily: boolean;
  isSample: boolean;
  length: number;
  correct: number;
  accuracy: number;
  score: number;
  maxScore: number;
  xpAwarded: number;
  avgResponseMs: number;
  durationMs: number;
  hints: number;
  concepts: ConceptReport[];
  path: { n: number; served: Difficulty; target: Difficulty; correct: boolean }[];
  weakest: ConceptReport | null;
  review: ReviewItem[];
  newAchievements: { id: string; name: string }[];
}

export async function getResults(user: Profile, id: string, now = Date.now()): Promise<SessionResults> {
  const loaded = await load(user, id);
  const { quiz } = loaded;
  let { session } = loaded;
  if (session.status === "active") {
    if (!isExpired(session, now)) throw new AppError("conflict", "This quiz is still in progress.");
    session = await complete(user, session, now);
  } else if (session.xpAwarded === 0 && !session.isSample) {
    session = await settle(user, session, now);
  }

  const concepts = new Map<string, ConceptReport>();
  for (const a of session.answers) {
    const key = conceptKey(a.topic, a.concept);
    const c = concepts.get(key) ?? {
      topic: a.topic, concept: a.concept, answered: 0, correct: 0, before: a.masteryBefore, after: 0, hints: 0,
    };
    c.answered += 1;
    c.correct += a.correct ? 1 : 0;
    c.hints += a.hintUsed ? 1 : 0;
    c.after = a.masteryAfter;
    concepts.set(key, c);
  }
  const list = [...concepts.values()].sort((a, b) => a.after - b.after);
  const right = session.answers.filter((a) => a.correct).length;
  const unlocked = await getStore().listAchievements(user.id);
  const finishedAt = session.completedAt ?? now;
  const newAchievements = ACHIEVEMENTS.filter((a) =>
    unlocked.some((u) => u.achievementId === a.id && Math.abs(u.unlockedAt - finishedAt) < 5_000),
  ).map(({ id: aid, name }) => ({ id: aid, name }));

  return {
    id: session.id,
    quizId: quiz.id,
    title: session.title,
    topic: session.topic,
    mode: session.mode,
    source: quiz.source,
    isDaily: session.dailyDate !== null,
    isSample: session.isSample,
    length: session.length,
    correct: right,
    accuracy: Math.round((right / session.length) * 100),
    score: session.score,
    maxScore: session.length * 100,
    xpAwarded: session.xpAwarded,
    avgResponseMs: session.answers.length
      ? session.answers.reduce((n, a) => n + a.responseMs, 0) / session.answers.length
      : 0,
    durationMs: finishedAt - session.startedAt,
    hints: session.answers.filter((a) => a.hintUsed).length,
    concepts: list,
    path: session.answers.map((a, i) => ({ n: i + 1, served: a.difficulty, target: a.targetAfter, correct: a.correct })),
    weakest: list.find((c) => c.correct < c.answered) ?? null,
    review: session.answers.map((answer) => {
      const q = quiz.questions.find((x) => x.id === answer.questionId)!;
      return { question: toPublic(q), answer, correctAnswerIndex: q.correctAnswerIndex, explanation: q.explanation };
    }),
    newAchievements,
  };
}

/** For the tutor: only questions the learner has already been shown the answer to. */
export async function getAnsweredQuestion(user: Profile, sessionId: string, questionId: string) {
  const { session, quiz } = await load(user, sessionId);
  const answer = session.answers.find((a) => a.questionId === questionId);
  const question = quiz.questions.find((q) => q.id === questionId);
  if (!answer || !question || (session.mode === "exam" && session.status === "active")) {
    throw new AppError("forbidden", "The tutor can help once you have answered this question.");
  }
  return { answer, question };
}
