import { ANSWER_GRACE_MS, EXAM_DEFAULT_SECONDS } from "@/constants/config";
import {
  advance,
  applyMastery,
  conceptKey,
  initialEngineState,
  selectNext,
  startingDifficulty,
  type MasteryMap,
} from "@/lib/adaptive/engine";
import { AppError } from "@/lib/errors";
import { quizPoints } from "@/lib/scoring/scoring";
import type {
  ConceptMastery,
  Question,
  Quiz,
  QuizMode,
  QuizSession,
  SessionAnswer,
} from "@/types";

/** Pure session rules. The service layer adds storage; the demo seeder reuses this as is. */

export function allowedModes(quiz: Pick<Quiz, "difficulty">): QuizMode[] {
  return quiz.difficulty === "adaptive" ? ["adaptive"] : ["practice", "exam"];
}

export function createSession(args: {
  id: string;
  userId: string;
  quiz: Quiz;
  mode: QuizMode;
  timed: boolean;
  mastery: MasteryMap;
  now: number;
  isSample?: boolean;
}): QuizSession {
  const { quiz, mode, now } = args;
  if (!allowedModes(quiz).includes(mode)) {
    throw new AppError("bad_request", "That mode is not available for this quiz.");
  }
  const seconds = quiz.timeLimit ?? (mode === "exam" ? EXAM_DEFAULT_SECONDS : 30);
  const difficulty =
    quiz.difficulty === "adaptive" ? startingDifficulty(quiz.questions, args.mastery) : quiz.difficulty;
  return {
    id: args.id,
    userId: args.userId,
    quizId: quiz.id,
    title: quiz.title,
    topic: quiz.topic,
    category: quiz.category,
    mode,
    status: "active",
    length: Math.min(quiz.length, quiz.questions.length),
    version: 0,
    startedAt: now,
    completedAt: null,
    expiresAt: mode === "exam" ? now + seconds * 1000 * quiz.length : null,
    perQuestionSeconds: mode !== "exam" && args.timed ? seconds : null,
    currentQuestionId: null,
    currentServedAt: null,
    currentHintUsed: false,
    currentPick: null,
    engine: initialEngineState(difficulty),
    answers: [],
    score: 0,
    xpAwarded: 0,
    dailyDate: quiz.dailyDate,
    isSample: args.isSample ?? false,
  };
}

/** Serving is idempotent: refreshing the page never restarts the clock on a question. */
export function serveNext(
  session: QuizSession,
  quiz: Quiz,
  mastery: MasteryMap,
  now: number,
): QuizSession {
  if (session.status !== "active") throw new AppError("conflict", "This quiz is already finished.");
  if (session.currentQuestionId) return session;
  if (session.answers.length >= session.length) return session;

  let question: Question | undefined;
  let pick = null;
  if (session.mode === "adaptive") {
    const chosen = selectNext({
      pool: quiz.questions,
      askedIds: new Set(session.answers.map((a) => a.questionId)),
      recentConcepts: session.answers.map((a) => a.concept),
      state: session.engine,
      mastery,
      focusConcept: quiz.focusConcept,
    });
    question = chosen?.question;
    pick = chosen?.reason ?? null;
  } else {
    question = quiz.questions[session.answers.length];
  }
  if (!question) throw new AppError("conflict", "This quiz has no more questions.");
  return {
    ...session,
    currentQuestionId: question.id,
    currentServedAt: now,
    currentHintUsed: false,
    currentPick: pick,
  };
}

export const isExpired = (s: QuizSession, now: number) =>
  s.expiresAt !== null && now > s.expiresAt + ANSWER_GRACE_MS;

export function answerCurrent(
  session: QuizSession,
  quiz: Quiz,
  mastery: MasteryMap,
  input: { questionId: string; selectedIndex: number | null },
  now: number,
): { session: QuizSession; answer: SessionAnswer; mastery: ConceptMastery } {
  if (session.status !== "active") throw new AppError("conflict", "This quiz is already finished.");
  if (session.answers.some((a) => a.questionId === input.questionId)) {
    throw new AppError("conflict", "You already answered this question.");
  }
  if (session.currentQuestionId !== input.questionId || session.currentServedAt === null) {
    throw new AppError("conflict", "That is not the current question.");
  }
  if (isExpired(session, now)) throw new AppError("conflict", "The exam time is up.");
  const q = quiz.questions.find((x) => x.id === input.questionId);
  if (!q) throw new AppError("not_found", "Question not found.");
  if (input.selectedIndex !== null && input.selectedIndex >= q.options.length) {
    throw new AppError("bad_request", "That is not one of the options.");
  }

  const limitMs = session.perQuestionSeconds ? session.perQuestionSeconds * 1000 : null;
  const elapsed = Math.max(0, now - session.currentServedAt);
  const late = limitMs !== null && elapsed > limitMs + ANSWER_GRACE_MS;
  const timedOut = late || input.selectedIndex === null;
  const selectedIndex = late ? null : input.selectedIndex;
  const correct = !timedOut && selectedIndex === q.correctAnswerIndex;
  const responseMs = limitMs === null ? elapsed : Math.min(elapsed, limitMs);

  const outcome = {
    topic: q.topic,
    concept: q.concept,
    difficulty: q.difficulty,
    correct,
    hintUsed: session.currentHintUsed,
    responseMs,
  };
  const before = mastery.get(conceptKey(q.topic, q.concept));
  const after = applyMastery(before, outcome, now);
  const engine = advance(session.engine, outcome, session.mode === "adaptive");
  if (after.score > (before?.score ?? 0)) {
    engine.events.push({ kind: "mastery_up", message: "Mastery improved" });
  }

  const answer: SessionAnswer = {
    questionId: q.id,
    concept: q.concept,
    topic: q.topic,
    difficulty: q.difficulty,
    selectedIndex,
    correct,
    timedOut,
    hintUsed: session.currentHintUsed,
    responseMs,
    points: quizPoints(correct),
    masteryBefore: before?.score ?? 0,
    masteryAfter: after.score,
    targetAfter: engine.state.difficulty,
    events: engine.events,
    pick: session.currentPick,
    answeredAt: now,
  };
  return {
    session: {
      ...session,
      engine: engine.state,
      answers: [...session.answers, answer],
      score: session.score + answer.points,
      currentQuestionId: null,
      currentServedAt: null,
      currentHintUsed: false,
      currentPick: null,
    },
    answer,
    mastery: after,
  };
}
