import { describe, expect, it } from "vitest";
import { questionProblems, toQuestions, type AiQuiz } from "@/lib/validation/questions";
import { question } from "../helpers/fixtures";

type Raw = AiQuiz["questions"][number];
const raw = (over: Partial<Raw> = {}): Raw => ({
  type: "multiple_choice", question: "Which planet is known as the red planet?", correctAnswer: "Mars",
  wrongAnswers: ["Venus", "Jupiter", "Saturn"], explanation: "Iron oxide gives Mars its colour.",
  difficulty: "beginner", concept: "Planets", hint: "Named after a god of war.", ...over,
});
const expectation = { topic: "Space", count: 2, format: "multiple_choice" as const, difficulty: "beginner" as const };
const check = (...items: Raw[]) => toQuestions(items, expectation, "t");

describe("AI response validation", () => {
  it("accepts a good question and points the index at the right option", () => {
    const { questions, rejected } = check(raw());
    expect(rejected).toEqual([]);
    expect(questions[0].options[questions[0].correctAnswerIndex]).toBe("Mars");
    expect(questions[0].topic).toBe("Space");
  });
  it.each([
    ["duplicate options", { wrongAnswers: ["mars ", "Venus", "Saturn"] }, /options repeat/],
    ["too few options", { wrongAnswers: ["Venus"] }, /expected 4 options/],
    ["empty option", { wrongAnswers: ["", "Venus", "Saturn"] }, /option is empty/],
    ["missing explanation", { explanation: " " }, /explanation/],
    ["missing concept", { concept: "" }, /concept/],
    ["wrong level", { difficulty: "expert" as const }, /wrong difficulty/],
    ["wrong format", { type: "true_false" as const, correctAnswer: "True", wrongAnswers: ["False"] }, /wrong format/],
  ])("rejects %s", (_name, over, reason) => {
    const { questions, rejected } = check(raw(over));
    expect(questions).toEqual([]);
    expect(rejected[0]).toMatch(reason);
  });
  it("rejects repeated questions, including against an earlier batch", () => {
    expect(check(raw(), raw({ question: "which planet is known as the RED planet" })).questions).toHaveLength(1);
    const first = check(raw()).questions;
    expect(toQuestions([raw()], expectation, "t", first).questions).toEqual([]);
  });
  it("never returns more than asked for", () => {
    const many = [1, 2, 3, 4].map((n) => raw({ question: `Question number ${n} about planets?` }));
    expect(check(...many).questions).toHaveLength(2);
  });
  it("orders true/false options consistently", () => {
    const { questions } = toQuestions([raw({ type: "true_false", correctAnswer: "False", wrongAnswers: ["True"] })], { ...expectation, format: "mixed" }, "t");
    expect(questions[0]).toMatchObject({ options: ["True", "False"], correctAnswerIndex: 1 });
  });
  it("flags an out-of-range answer index", () => {
    expect(questionProblems(question({ correctAnswerIndex: 4 }))).toContain("correct answer index is out of range");
    expect(questionProblems(question({ correctAnswerIndex: -1 }))).toHaveLength(1);
  });
});
