import "server-only";
import { DIFFICULTIES, type Question } from "@/types";
import { computing } from "./computing";
import { humanities } from "./humanities";
import { sciences } from "./sciences";
import type { BankConcept, BankTopic } from "./types";

export const BANK_TOPICS: BankTopic[] = [...computing, ...sciences, ...humanities];

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-");

/** Flat, authored-order questions (correct answer first; the quiz builder shuffles). */
export const BANK_QUESTIONS: Question[] = BANK_TOPICS.flatMap((t) =>
  t.concepts.flatMap((c) =>
    c.rows.map(([question, options, explanation, hint], i): Question => ({
      id: `${t.slug}.${slug(c.concept)}.${i + 1}`,
      type: "multiple_choice",
      question,
      options: [...options],
      correctAnswerIndex: 0,
      explanation,
      difficulty: DIFFICULTIES[i],
      topic: t.topic,
      concept: c.concept,
      hint,
    })),
  ),
);

export function questionsForTopic(topic: string): Question[] {
  return BANK_QUESTIONS.filter((q) => q.topic === topic);
}

/** Matches free text to a bank topic. Returns null rather than guessing. */
export function matchBankTopic(text: string): BankTopic | null {
  const t = ` ${text.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim()} `;
  let best: { topic: BankTopic; len: number } | null = null;
  for (const topic of BANK_TOPICS) {
    const names = [topic.topic, ...topic.keywords, ...topic.concepts.map((c) => c.concept)];
    for (const name of names) {
      const n = name.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
      if (t.includes(` ${n} `) && (!best || n.length > best.len)) best = { topic, len: n.length };
    }
  }
  return best?.topic ?? null;
}

export function findConceptNote(concept: string): (BankConcept["note"] & { topic: string }) | null {
  for (const t of BANK_TOPICS) {
    const c = t.concepts.find((x) => x.concept.toLowerCase() === concept.toLowerCase());
    if (c) return { ...c.note, topic: t.topic };
  }
  return null;
}
