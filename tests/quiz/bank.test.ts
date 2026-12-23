import { describe, expect, it } from "vitest";
import { BANK_QUESTIONS, BANK_TOPICS, findConceptNote, matchBankTopic } from "@/constants/bank";
import { TOPICS } from "@/constants/topics";
import { AppError } from "@/lib/errors";
import { buildFromBank } from "@/lib/quiz/bank";
import { questionProblems } from "@/lib/validation/questions";
import { DIFFICULTIES } from "@/types";

const build = (over = {}) => buildFromBank({ topic: "databases", category: "Custom Topic", difficulty: "intermediate", count: 5, format: "multiple_choice", seed: "s", ...over });

describe("the browser-safe topic list", () => {
  it("matches the bank and contains no questions", () => {
    expect(TOPICS).toEqual(
      BANK_TOPICS.map(({ slug, topic, category, blurb, concepts }) => ({ slug, topic, category, blurb, concepts: concepts.map((c) => c.concept) })),
    );
  });
});

describe("question bank", () => {
  it("holds at least 50 valid questions in 5+ categories, with every concept at every level", () => {
    expect(BANK_QUESTIONS.length).toBeGreaterThanOrEqual(150);
    expect(new Set(BANK_TOPICS.map((t) => t.category)).size).toBeGreaterThanOrEqual(5);
    for (const q of BANK_QUESTIONS) expect(questionProblems(q), q.id).toEqual([]);
    expect(new Set(BANK_QUESTIONS.map((q) => q.id)).size).toBe(BANK_QUESTIONS.length);
    expect(new Set(BANK_QUESTIONS.map((q) => q.question)).size).toBe(BANK_QUESTIONS.length);
    for (const t of BANK_TOPICS) for (const c of t.concepts) {
      expect(findConceptNote(c.concept)?.topic).toBe(t.topic);
      expect(BANK_QUESTIONS.filter((q) => q.concept === c.concept).map((q) => q.difficulty)).toEqual([...DIFFICULTIES]);
    }
  });
  it("never lets a hint contain the answer", () => {
    const leaks = BANK_QUESTIONS.filter((q) => {
      const a = q.options[0].toLowerCase();
      return a.length > 3 && new RegExp(`\\b${a.replace(/[^\p{L}\p{N}]+/gu, ".")}\\b`, "u").test(q.hint!.toLowerCase());
    });
    expect(leaks.map((q) => q.id)).toEqual([]);
  });
});

describe("bank quizzes", () => {
  it("matches free text to a topic and refuses to guess", () => {
    expect(matchBankTopic("Intro to machine learning")?.slug).toBe("ai");
    expect(matchBankTopic("normalization")?.slug).toBe("databases");
    expect(matchBankTopic("medieval basket weaving")).toBeNull();
    expect(() => build({ topic: "medieval basket weaving" })).toThrow(AppError);
  });
  it("keeps the right answer right after shuffling", () => {
    for (const q of build({ difficulty: "adaptive", count: 15 }).questions) {
      const source = BANK_QUESTIONS.find((b) => b.id === q.id)!;
      expect(q.options[q.correctAnswerIndex]).toBe(source.options[0]);
    }
  });
  it("builds truthful true/false questions", () => {
    const { questions } = build({ difficulty: "adaptive", format: "true_false", count: 15 });
    expect(new Set(questions.map((q) => q.correctAnswerIndex)).size).toBe(2);
    for (const q of questions) {
      const right = BANK_QUESTIONS.find((b) => b.id === q.id)!.options[0];
      expect(q.options).toEqual(["True", "False"]);
      expect(q.question.includes(`“${right}”`)).toBe(q.correctAnswerIndex === 0);
    }
  });
  it("says so when it has to borrow from other levels or runs short", () => {
    expect(build({ count: 5 }).notice).toMatch(/4 intermediate questions/);
    const all = build({ count: 20 });
    expect(all.length).toBe(16);
    expect(all.notice).toMatch(/holds 16 questions/);
    expect(new Set(all.questions.map((q) => q.id)).size).toBe(16);
  });
  it("prefers questions the learner has not seen", () => {
    const first = build({ count: 5, category: "Computer Science", topic: "" }).questions.map((q) => q.id);
    const second = build({ count: 5, category: "Computer Science", topic: "", seenIds: new Set(first) }).questions;
    expect(second.filter((q) => first.includes(q.id) && q.difficulty === "intermediate").length).toBeLessThanOrEqual(2);
  });
});
