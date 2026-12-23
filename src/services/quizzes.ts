import "server-only";
import { randomUUID } from "node:crypto";
import { BANK_TOPICS } from "@/constants/bank";
import { generateWithAI } from "@/lib/ai/generate-quiz";
import { getStore } from "@/lib/database";
import { hasAI } from "@/lib/env";
import { AppError } from "@/lib/errors";
import { buildFromBank } from "@/lib/quiz/bank";
import { seeded } from "@/lib/random";
import { utcDate } from "@/lib/scoring/scoring";
import type { GenerateInput } from "@/lib/validation/schemas";
import type { Profile, Quiz, QuizSummary } from "@/types";

export function toSummary(q: Quiz): QuizSummary {
  return {
    id: q.id,
    title: q.title,
    topic: q.topic,
    category: q.category,
    difficulty: q.difficulty,
    format: q.format,
    language: q.language,
    timeLimit: q.timeLimit,
    length: q.length,
    poolSize: q.questions.length,
    concepts: [...new Set(q.questions.map((x) => x.concept))],
    source: q.source,
    saved: q.saved,
    dailyDate: q.dailyDate,
    createdAt: q.createdAt,
  };
}

/** Quizzes are private: someone else's id behaves exactly like a missing one. */
export async function getOwnQuiz(user: Profile, id: string): Promise<Quiz> {
  const quiz = await getStore().getQuiz(id);
  if (!quiz || quiz.ownerId !== user.id) throw new AppError("not_found", "This quiz does not exist.");
  return quiz;
}

async function seenQuestionIds(userId: string) {
  const sessions = await getStore().listSessions(userId, 15);
  return new Set(sessions.flatMap((s) => s.answers.map((a) => a.questionId)));
}

export async function generateQuiz(
  user: Profile,
  input: GenerateInput,
  now = Date.now(),
): Promise<{ quiz: QuizSummary; notice: string | null }> {
  const id = randomUUID();
  const base = {
    id,
    ownerId: user.id,
    difficulty: input.difficulty,
    format: input.format,
    timeLimit: input.timeLimit || null,
    focusConcept: input.focusConcept || null,
    saved: false,
    dailyDate: null,
    createdAt: now,
  };

  let aiFailure: string | null = null;
  if (hasAI() && !input.preferBank) {
    const topic = input.topic || input.category;
    const adaptive = input.difficulty === "adaptive";
    // An adaptive session needs spare questions at every level to choose from.
    const poolSize = adaptive ? Math.min(24, input.count + 8) : input.count;
    try {
      const made = await generateWithAI({
        topic,
        category: input.category,
        language: input.language,
        focusConcept: base.focusConcept,
        expect: {
          topic,
          count: poolSize,
          format: input.format,
          difficulty: input.difficulty === "adaptive" ? null : input.difficulty,
        },
        idPrefix: `ai-${id.slice(0, 8)}`,
      });
      const quiz: Quiz = {
        ...base,
        title: made.title,
        topic,
        category: input.category,
        language: input.language,
        length: input.count,
        source: "ai",
        questions: made.questions,
      };
      await getStore().saveQuiz(quiz);
      return { quiz: toSummary(quiz), notice: null };
    } catch (e) {
      if (!(e instanceof AppError) || e.code !== "ai_unavailable") throw e;
      aiFailure = e.message;
    }
  }

  if (input.language !== "English") {
    throw new AppError(
      "ai_unavailable",
      aiFailure ?? `${input.language} quizzes need live AI. The curated bank is in English.`,
    );
  }
  let bank;
  try {
    bank = buildFromBank({
      topic: input.topic,
      category: input.category,
      difficulty: input.difficulty,
      count: input.count,
      format: input.format,
      seed: id,
      seenIds: await seenQuestionIds(user.id),
    });
  } catch (e) {
    if (aiFailure && e instanceof AppError) throw new AppError("ai_unavailable", `${aiFailure} ${e.message}`);
    throw e;
  }
  const quiz: Quiz = {
    ...base,
    title: base.focusConcept ? `${base.focusConcept} practice` : `${bank.topic} quiz`,
    topic: bank.topic,
    category: bank.category,
    language: "English",
    length: bank.length,
    source: "bank",
    questions: bank.questions,
  };
  await getStore().saveQuiz(quiz);
  const notices = [aiFailure ? `${aiFailure} This quiz comes from the curated bank instead.` : null, bank.notice];
  return { quiz: toSummary(quiz), notice: notices.filter(Boolean).join(" ") || null };
}

/* ------------------------------------------------------ daily challenge */

export const DAILY_LENGTH = 6;

/** The same topic for everyone on a given UTC day. */
export function dailyChallenge(now: number) {
  const date = utcDate(now);
  const t = BANK_TOPICS[Math.floor(seeded(`daily:${date}`)() * BANK_TOPICS.length)];
  return { date, topic: t.topic, slug: t.slug, category: t.category, blurb: t.blurb, length: DAILY_LENGTH, minutes: 4 };
}

export async function createDailyQuiz(user: Profile, now = Date.now()): Promise<QuizSummary> {
  const daily = dailyChallenge(now);
  const bank = buildFromBank({
    topic: daily.topic,
    category: daily.category,
    difficulty: "adaptive",
    count: DAILY_LENGTH,
    format: "multiple_choice",
    seed: `daily:${daily.date}`,
  });
  const quiz: Quiz = {
    id: randomUUID(),
    ownerId: user.id,
    title: `Daily challenge: ${daily.topic}`,
    topic: bank.topic,
    category: bank.category,
    difficulty: "adaptive",
    format: "multiple_choice",
    language: "English",
    timeLimit: null,
    length: bank.length,
    focusConcept: null,
    source: "bank",
    saved: false,
    dailyDate: daily.date,
    createdAt: now,
    questions: bank.questions,
  };
  await getStore().saveQuiz(quiz);
  return toSummary(quiz);
}
