import { describe, expect, it } from "vitest";
import { ANSWER_GRACE_MS } from "@/constants/config";
import { answerCurrent, createSession, serveNext } from "@/lib/quiz/session";
import type { QuizMode, QuizSession } from "@/types";
import { quiz, T0 } from "../helpers/fixtures";

const none = new Map();
const begin = (mode: QuizMode, over = {}, timed = false) => {
  const q = quiz("u", { difficulty: mode === "adaptive" ? "adaptive" : "intermediate", length: 5, ...over });
  return { q, s: serveNext(createSession({ id: "s", userId: "u", quiz: q, mode, timed, mastery: none, now: T0 }), q, none, T0) };
};
const right = (q: ReturnType<typeof quiz>, s: QuizSession) => q.questions.find((x) => x.id === s.currentQuestionId)!.correctAnswerIndex;

describe("sessions", () => {
  it("scores 100 per correct answer and rejects a duplicate submission", () => {
    const { q, s } = begin("practice");
    const input = { questionId: s.currentQuestionId!, selectedIndex: right(q, s) };
    const one = answerCurrent(s, q, none, input, T0 + 2000);
    expect(one.session.score).toBe(100);
    expect(one.answer.responseMs).toBe(2000);
    expect(() => answerCurrent(one.session, q, none, input, T0 + 2100)).toThrow(/already answered/);
  });
  it("only accepts the question that was served", () => {
    const { q, s } = begin("practice");
    const other = q.questions.find((x) => x.id !== s.currentQuestionId)!;
    expect(() => answerCurrent(s, q, none, { questionId: other.id, selectedIndex: 0 }, T0)).toThrow(/not the current/);
  });
  it("does not restart the clock when the page is refreshed", () => {
    const { q, s } = begin("practice", {}, true);
    expect(serveNext(s, q, none, T0 + 9000)).toBe(s);
  });
  it("marks a late answer as timed out, even if it was right", () => {
    const { q, s } = begin("practice", { timeLimit: 15 }, true);
    const at = (ms: number) => answerCurrent(s, q, none, { questionId: s.currentQuestionId!, selectedIndex: right(q, s) }, T0 + ms).answer;
    expect(at(15_000 + ANSWER_GRACE_MS)).toMatchObject({ correct: true, timedOut: false });
    expect(at(15_001 + ANSWER_GRACE_MS)).toMatchObject({ correct: false, timedOut: true, selectedIndex: null });
  });
  it("gives an exam one deadline and closes it on time", () => {
    const { q, s } = begin("exam", { timeLimit: 30 });
    expect(s.expiresAt).toBe(T0 + 150_000);
    expect(() => answerCurrent(s, q, none, { questionId: s.currentQuestionId!, selectedIndex: 0 }, T0 + 152_000)).toThrow(/time is up/);
  });
  it("only allows modes that suit the quiz", () => {
    expect(() => begin("exam", { difficulty: "adaptive" })).toThrow(/not available/);
  });
  it("climbs from intermediate to expert for a perfect learner, and drops for a struggling one", () => {
    const play = (win: boolean) => {
      const { q, s: first } = begin("adaptive", { length: 10 });
      let s = first;
      let m = new Map(none);
      while (s.answers.length < s.length) {
        s = serveNext(s, q, m, T0);
        const r = answerCurrent(s, q, m, { questionId: s.currentQuestionId!, selectedIndex: (right(q, s) + (win ? 0 : 1)) % 4 }, T0 + 1000);
        m = new Map(m).set(`${r.mastery.topic}::${r.mastery.concept}`.toLowerCase(), r.mastery);
        s = r.session;
      }
      return s.answers.map((a) => a.targetAfter);
    };
    expect(play(true).at(-1)).toBe("expert");
    expect(play(false).at(-1)).toBe("beginner");
  });
});
