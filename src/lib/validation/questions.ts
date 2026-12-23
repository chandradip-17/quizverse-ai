import { z } from "zod";
import { seeded, shuffle } from "@/lib/random";
import { DIFFICULTIES, type Difficulty, type Question, type QuestionFormat } from "@/types";

/**
 * What we ask the model for. The right answer is a separate field rather than an
 * index, so "exactly one correct option" holds by construction and the model
 * cannot mislabel a position. `toQuestions` converts it to the app's shape.
 */
export const aiQuizSchema = z.object({
  title: z.string(),
  questions: z.array(
    z.object({
      type: z.enum(["multiple_choice", "true_false"]),
      question: z.string(),
      correctAnswer: z.string(),
      wrongAnswers: z.array(z.string()),
      explanation: z.string(),
      difficulty: z.enum(DIFFICULTIES),
      concept: z.string(),
      hint: z.string(),
    }),
  ),
});
export type AiQuiz = z.infer<typeof aiQuizSchema>;

const norm = (s: string) => s.toLowerCase().replace(/[\s\p{P}]+/gu, " ").trim();

export interface Expectation {
  topic: string;
  count: number;
  format: QuestionFormat;
  /** Null when a spread of levels is wanted (adaptive). */
  difficulty: Difficulty | null;
}

/** Every rule a question must satisfy before it is stored. Returns the reasons it fails. */
export function questionProblems(q: Question): string[] {
  const out: string[] = [];
  if (q.question.trim().length < 8) out.push("question text is missing");
  if (q.explanation.trim().length < 8) out.push("explanation is missing");
  if (!q.concept.trim()) out.push("concept is missing");
  const wanted = q.type === "true_false" ? 2 : 4;
  if (q.options.length !== wanted) out.push(`expected ${wanted} options`);
  if (q.options.some((o) => !o.trim())) out.push("an option is empty");
  if (new Set(q.options.map(norm)).size !== q.options.length) out.push("options repeat");
  if (
    !Number.isInteger(q.correctAnswerIndex) ||
    q.correctAnswerIndex < 0 ||
    q.correctAnswerIndex >= q.options.length
  ) {
    out.push("correct answer index is out of range");
  }
  return out;
}

export interface Validated {
  questions: Question[];
  rejected: string[];
}

/** Keeps the questions that pass, reports the ones that do not. */
export function toQuestions(
  raw: AiQuiz["questions"],
  expect: Expectation,
  idPrefix: string,
  existing: Question[] = [],
): Validated {
  const seen = new Set(existing.map((q) => norm(q.question)));
  const questions: Question[] = [];
  const rejected: string[] = [];
  raw.forEach((r, i) => {
    const id = `${idPrefix}-${existing.length + i + 1}`;
    const isTf = r.type === "true_false";
    const options = isTf
      ? [r.correctAnswer, ...r.wrongAnswers].sort((a, b) => (norm(a) === "true" ? -1 : norm(b) === "true" ? 1 : 0))
      : shuffle([r.correctAnswer, ...r.wrongAnswers], seeded(id));
    const q: Question = {
      id,
      type: r.type,
      question: r.question.trim(),
      options: options.map((o) => o.trim()),
      correctAnswerIndex: options.indexOf(r.correctAnswer),
      explanation: r.explanation.trim(),
      difficulty: r.difficulty,
      topic: expect.topic,
      concept: r.concept.trim(),
      hint: r.hint.trim() || null,
    };
    const problems = questionProblems(q);
    if (expect.difficulty && q.difficulty !== expect.difficulty) problems.push("wrong difficulty");
    if (expect.format !== "mixed" && q.type !== expect.format) problems.push("wrong format");
    if (seen.has(norm(q.question))) problems.push("duplicate question");
    if (problems.length) {
      rejected.push(`#${i + 1}: ${problems.join(", ")}`);
      return;
    }
    seen.add(norm(q.question));
    questions.push(q);
  });
  return { questions: questions.slice(0, Math.max(0, expect.count - existing.length)), rejected };
}
