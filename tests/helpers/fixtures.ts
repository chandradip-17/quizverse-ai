import { randomUUID } from "node:crypto";
import { newPlayer } from "@/lib/battle/engine";
import { buildFromBank } from "@/lib/quiz/bank";
import type { BattlePlayer, BattleRoom, Profile, Question, Quiz } from "@/types";

export const T0 = Date.UTC(2026, 0, 15, 12, 0, 0);

export const question = (over: Partial<Question> = {}): Question => ({
  id: "q1", type: "multiple_choice", question: "What is two plus two?", options: ["3", "4", "5", "6"],
  correctAnswerIndex: 1, explanation: "Two plus two is four.", difficulty: "intermediate",
  topic: "Maths", concept: "Addition", hint: "Count on your fingers.", ...over,
});

export const profile = (over: Partial<Profile> = {}): Profile => ({
  id: randomUUID(), displayName: "Test Learner", avatar: "orbit", xp: 0, currentStreak: 0, bestStreak: 0,
  lastActiveDate: null, preferredTopics: [], learningGoal: "", dailyGoal: 10, isGuest: true,
  hasSampleData: false, createdAt: T0, ...over,
});

export const quiz = (ownerId: string, over: Partial<Quiz> = {}): Quiz => {
  const bank = buildFromBank({
    topic: "Database Systems", category: "", difficulty: over.difficulty ?? "adaptive", count: over.length ?? 10,
    format: "multiple_choice", seed: "test",
  });
  return {
    id: randomUUID(), ownerId, title: "Databases", topic: bank.topic, category: bank.category, difficulty: "adaptive",
    format: "multiple_choice", language: "English", timeLimit: null, length: bank.length, focusConcept: null,
    source: "bank", saved: false, dailyDate: null, createdAt: T0, questions: bank.questions, ...over,
  };
};

export const player = (id: string, over: Partial<BattlePlayer> = {}): BattlePlayer => ({
  ...newPlayer({ id, name: id, avatar: "orbit", level: 1 }, T0), ...over,
});

export const room = (over: Partial<BattleRoom> = {}): BattleRoom => ({
  id: randomUUID(), code: "ABC234", quizId: randomUUID(), hostId: "host", status: "waiting", version: 0,
  title: "Test battle", topic: "Maths", difficulty: "intermediate", source: "bank", secondsPerRound: 10,
  questions: [question({ id: "q1" }), question({ id: "q2", question: "What is three plus one?" })],
  round: -1, roundStartsAt: null, roundEndsAt: null, resultsEndAt: null, createdAt: T0, expiresAt: T0 + 1_800_000,
  completedAt: null, cancelReason: null, settled: false, players: [player("host", { ready: true })], submissions: [], ...over,
});
