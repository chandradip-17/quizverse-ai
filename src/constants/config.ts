import type { Difficulty } from "@/types";

/** Every tunable number in the product lives here and is documented in docs/ADAPTIVE_ENGINE.md. */

export const DIFFICULTY_LABEL: Record<Difficulty | "adaptive", string> = {
  beginner: "Beginner",
  intermediate: "Intermediate",
  advanced: "Advanced",
  expert: "Expert",
  adaptive: "Adaptive",
};

export const ADAPTIVE = {
  correctToLevelUp: 3,
  wrongToLevelDown: 2,
  /** Highest mastery a correct answer at each level can prove. */
  ceiling: { beginner: 40, intermediate: 65, advanced: 85, expert: 100 },
  /** Lowest mastery a miss at each level can push you towards. */
  floor: { beginner: 0, intermediate: 10, advanced: 25, expert: 40 },
  gainRate: 0.35,
  assistedGainRate: 0.15,
  lossRate: 0.3,
  /** Correct, but slower than twice the expected time: gain is scaled by this. */
  slowFactor: 0.8,
  expectedMs: { beginner: 15_000, intermediate: 20_000, advanced: 30_000, expert: 40_000 },
  strongAt: 65,
  masteredAt: 80,
  weakBelow: 40,
} as const satisfies {
  ceiling: Record<Difficulty, number>;
  floor: Record<Difficulty, number>;
  expectedMs: Record<Difficulty, number>;
  [k: string]: unknown;
};

export const SCORING = {
  base: 100,
  /** Battle only. Linear: full bonus at 0 s, nothing at the buzzer. */
  maxTimeBonus: 50,
  /** Battle only. +10 for the 2nd correct in a row, +20 for the 3rd, capped. */
  streakStep: 10,
  maxStreakBonus: 50,
} as const;

export const XP = {
  correct: 10,
  quizComplete: 25,
  dailyChallenge: 50,
  battleWin: 75,
} as const;

export const LEVELS = [
  { level: 1, name: "Novice", xp: 0 },
  { level: 2, name: "Explorer", xp: 250 },
  { level: 3, name: "Challenger", xp: 750 },
  { level: 4, name: "Scholar", xp: 1750 },
  { level: 5, name: "Master", xp: 3500 },
  { level: 6, name: "Quiz Legend", xp: 7000 },
] as const;

export const BATTLE = {
  maxPlayers: 8,
  maxBots: 3,
  countdownMs: 3_600,
  betweenRoundsMs: 900,
  resultsMs: 7_000,
  /** Submissions that left the browser before the buzzer still count. */
  graceMs: 400,
  heartbeatMs: 5_000,
  /** How often each client asks for news when the database is the shared state. */
  pollMs: 1_000,
  pollLobbyMs: 1_500,
  /** A battle request with no reply by now is lost. Give up, say so, and ask again. */
  requestTimeoutMs: 6_000,
  disconnectedAfterMs: 16_000,
  hostGoneAfterMs: 30_000,
  lobbyTtlMs: 30 * 60_000,
  matchTtlMs: 2 * 60 * 60_000,
  roundOptions: [5, 7, 10],
  secondsOptions: [10, 15, 20, 30],
} as const;

export const QUESTION_COUNTS = [5, 10, 15, 20] as const;
export const TIME_LIMITS = [0, 15, 30, 45, 60] as const;
/** Exam mode needs a clock even if the quiz was generated without one. */
export const EXAM_DEFAULT_SECONDS = 45;
export const ANSWER_GRACE_MS = 1_500;
/** A quiz request with no reply by now is lost. The player then asks the server where the quiz stands. */
export const QUIZ_REQUEST_TIMEOUT_MS = 10_000;
export const QUIZ_RETRY_MS = 3_000;

export const CATEGORIES = [
  "Science",
  "Technology",
  "Mathematics",
  "History",
  "Geography",
  "General Knowledge",
  "Computer Science",
  "Custom Topic",
] as const;

export const LANGUAGES = ["English", "Hindi", "Spanish", "French", "German", "Bengali", "Tamil"] as const;

export const AVATARS = ["orbit", "prism", "ridge", "pulse", "helix", "delta", "tide", "ember"] as const;

export const ACHIEVEMENTS = [
  { id: "first-quiz", name: "First Quiz", condition: "Finish one quiz", target: 1, icon: "flag" },
  { id: "perfect-score", name: "Perfect Score", condition: "Get every answer right in a quiz of 5 or more", target: 1, icon: "target" },
  { id: "streak-3", name: "Three-Day Streak", condition: "Finish a quiz on 3 days in a row", target: 3, icon: "flame" },
  { id: "streak-5", name: "Five-Day Streak", condition: "Finish a quiz on 5 days in a row", target: 5, icon: "flame" },
  { id: "streak-10", name: "Ten-Day Streak", condition: "Finish a quiz on 10 days in a row", target: 10, icon: "flame" },
  { id: "battle-champion", name: "Battle Champion", condition: "Win a battle against another person", target: 1, icon: "swords" },
  { id: "rapid-thinker", name: "Rapid Thinker", condition: "Give 5 correct answers under 5 seconds in one quiz", target: 5, icon: "zap" },
  { id: "topic-master", name: "Topic Master", condition: "Reach 80 mastery in 3 concepts of one topic", target: 3, icon: "crown" },
] as const;
export type AchievementId = (typeof ACHIEVEMENTS)[number]["id"];
