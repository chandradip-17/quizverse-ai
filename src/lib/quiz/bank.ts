import { BANK_QUESTIONS, BANK_TOPICS, matchBankTopic, questionsForTopic } from "@/constants/bank";
import { DIFFICULTY_LABEL } from "@/constants/config";
import { AppError } from "@/lib/errors";
import { levelIndex } from "@/lib/adaptive/engine";
import { seeded, shuffle } from "@/lib/random";
import type { Question, QuestionFormat, QuizDifficulty } from "@/types";

/** Builds quizzes from the curated question bank. Deterministic for a given seed. */

function toTrueFalse(q: Question, rand: () => number): Question {
  const truth = rand() < 0.5;
  const wrong = q.options.filter((_, i) => i !== q.correctAnswerIndex);
  const right = q.options[q.correctAnswerIndex];
  const shown = truth ? right : wrong[Math.floor(rand() * wrong.length)];
  return {
    ...q,
    type: "true_false",
    question: `${q.question} Is “${shown}” the correct answer?`,
    options: ["True", "False"],
    correctAnswerIndex: truth ? 0 : 1,
    explanation: truth ? q.explanation : `The correct answer is “${right}”. ${q.explanation}`,
  };
}

function shuffleOptions(q: Question, rand: () => number): Question {
  const right = q.options[q.correctAnswerIndex];
  const options = shuffle(q.options, rand);
  return { ...q, options, correctAnswerIndex: options.indexOf(right) };
}

export interface BankRequest {
  topic: string;
  category: string;
  difficulty: QuizDifficulty;
  count: number;
  format: QuestionFormat;
  seed: string;
  seenIds?: Set<string>;
}

export interface BankResult {
  topic: string;
  category: string;
  questions: Question[];
  length: number;
  notice: string | null;
}

export function buildFromBank(req: BankRequest): BankResult {
  const matched = req.topic ? matchBankTopic(req.topic) : null;
  let pool: Question[];
  let topic: string;
  let category = req.category;
  if (matched) {
    pool = questionsForTopic(matched.topic);
    topic = matched.topic;
    category = matched.category;
  } else if (!req.topic && BANK_TOPICS.some((t) => t.category === req.category)) {
    const names = new Set(BANK_TOPICS.filter((t) => t.category === req.category).map((t) => t.topic));
    pool = BANK_QUESTIONS.filter((q) => names.has(q.topic));
    topic = names.size === 1 ? [...names][0] : req.category;
  } else {
    throw new AppError(
      "no_bank_match",
      `The curated bank has nothing on “${req.topic}”. It covers ${BANK_TOPICS.map((t) => t.topic).join(", ")}.`,
    );
  }

  const rand = seeded(req.seed);
  const seen = req.seenIds ?? new Set<string>();
  const unseenFirst = (qs: Question[]) =>
    shuffle(qs, rand).sort((a, b) => Number(seen.has(a.id)) - Number(seen.has(b.id)));

  let chosen: Question[];
  let notice: string | null = null;
  const length = Math.min(req.count, pool.length);
  if (req.difficulty === "adaptive") {
    chosen = unseenFirst(pool);
  } else {
    const target = levelIndex(req.difficulty);
    chosen = unseenFirst(pool)
      .sort((a, b) => Math.abs(levelIndex(a.difficulty) - target) - Math.abs(levelIndex(b.difficulty) - target))
      .slice(0, length);
    const exact = chosen.filter((q) => q.difficulty === req.difficulty).length;
    if (exact < length) {
      notice = `The curated bank has ${exact} ${DIFFICULTY_LABEL[req.difficulty].toLowerCase()} questions here, so ${length - exact} come from the nearest levels.`;
    }
    chosen = shuffle(chosen, rand);
  }
  if (length < req.count) {
    notice = `The curated bank holds ${pool.length} questions on this topic, so this quiz has ${length}.${notice ? ` ${notice}` : ""}`;
  }

  const questions = chosen.map((q, i) => {
    const asTf = req.format === "true_false" || (req.format === "mixed" && i % 2 === 1);
    return asTf ? toTrueFalse(q, rand) : shuffleOptions(q, rand);
  });
  return { topic, category, questions, length, notice };
}
