export const DIFFICULTIES = ["beginner", "intermediate", "advanced", "expert"] as const;
export type Difficulty = (typeof DIFFICULTIES)[number];
export type QuizDifficulty = Difficulty | "adaptive";

export type QuestionType = "multiple_choice" | "true_false";
export type QuestionFormat = "multiple_choice" | "true_false" | "mixed";
export type QuizSource = "ai" | "bank";
export type QuizMode = "practice" | "exam" | "adaptive";

/** Server-only shape. Never serialise this to a client before the answer is locked in. */
export interface Question {
  id: string;
  type: QuestionType;
  question: string;
  options: string[];
  correctAnswerIndex: number;
  explanation: string;
  difficulty: Difficulty;
  topic: string;
  concept: string;
  hint: string | null;
}

/** What a browser may see while a question is still open. */
export interface PublicQuestion {
  id: string;
  type: QuestionType;
  question: string;
  options: string[];
  difficulty: Difficulty;
  topic: string;
  concept: string;
  hasHint: boolean;
}

export interface Quiz {
  id: string;
  ownerId: string;
  title: string;
  topic: string;
  category: string;
  difficulty: QuizDifficulty;
  format: QuestionFormat;
  language: string;
  /** Seconds per question, or null for untimed. */
  timeLimit: number | null;
  /** Number of questions in one sitting. Adaptive quizzes hold a larger pool. */
  length: number;
  focusConcept: string | null;
  source: QuizSource;
  saved: boolean;
  dailyDate: string | null;
  createdAt: number;
  questions: Question[];
}

export interface QuizSummary {
  id: string;
  title: string;
  topic: string;
  category: string;
  difficulty: QuizDifficulty;
  format: QuestionFormat;
  language: string;
  timeLimit: number | null;
  length: number;
  poolSize: number;
  concepts: string[];
  source: QuizSource;
  saved: boolean;
  dailyDate: string | null;
  createdAt: number;
}

export type PickKind = "opening" | "reinforce" | "focus" | "weakest" | "level";
export interface PickReason {
  kind: PickKind;
  concept: string;
  target: Difficulty;
}

export type EngineEventKind =
  | "difficulty_up"
  | "difficulty_down"
  | "reinforce"
  | "mastery_up"
  | "challenge_unlocked";
export interface EngineEvent {
  kind: EngineEventKind;
  message: string;
}

export interface EngineState {
  difficulty: Difficulty;
  correctStreak: number;
  wrongStreak: number;
  /** Concepts missed this session that still need a different question. */
  reinforce: string[];
  reachedExpert: boolean;
}

export interface SessionAnswer {
  questionId: string;
  concept: string;
  topic: string;
  difficulty: Difficulty;
  selectedIndex: number | null;
  correct: boolean;
  timedOut: boolean;
  hintUsed: boolean;
  responseMs: number;
  points: number;
  masteryBefore: number;
  masteryAfter: number;
  targetAfter: Difficulty;
  events: EngineEvent[];
  pick: PickReason | null;
  answeredAt: number;
}

export interface QuizSession {
  id: string;
  userId: string;
  quizId: string;
  title: string;
  topic: string;
  category: string;
  mode: QuizMode;
  status: "active" | "completed";
  length: number;
  version: number;
  startedAt: number;
  completedAt: number | null;
  /** Whole-session deadline (exam mode). */
  expiresAt: number | null;
  perQuestionSeconds: number | null;
  currentQuestionId: string | null;
  currentServedAt: number | null;
  currentHintUsed: boolean;
  currentPick: PickReason | null;
  engine: EngineState;
  answers: SessionAnswer[];
  score: number;
  xpAwarded: number;
  dailyDate: string | null;
  isSample: boolean;
}

export interface ConceptMastery {
  topic: string;
  concept: string;
  score: number;
  attempts: number;
  correct: number;
  assisted: number;
  totalMs: number;
  lastPracticedAt: number;
}

export interface Profile {
  id: string;
  displayName: string;
  avatar: string;
  xp: number;
  currentStreak: number;
  bestStreak: number;
  lastActiveDate: string | null;
  preferredTopics: string[];
  learningGoal: string;
  dailyGoal: number;
  isGuest: boolean;
  hasSampleData: boolean;
  createdAt: number;
}

export type XpKind =
  | "correct_answers"
  | "quiz_complete"
  | "daily_challenge"
  | "battle_win"
  | "battle_correct"
  | "battle_played";
export interface XpEvent {
  key: string;
  kind: XpKind;
  amount: number;
  createdAt: number;
}

export interface UserAchievement {
  achievementId: string;
  unlockedAt: number;
}

/* ---------------------------------------------------------------- battle */

export type RoomStatus = "waiting" | "active" | "round_results" | "completed" | "cancelled";

export interface BattlePlayer {
  id: string;
  name: string;
  avatar: string;
  level: number;
  isBot: boolean;
  /** Bots only: probability weight used by the simulator. */
  botSkill: number | null;
  ready: boolean;
  score: number;
  streak: number;
  correctCount: number;
  correctMs: number;
  joinedAt: number;
  lastSeenAt: number;
  leftAt: number | null;
}

export interface BattleSubmission {
  round: number;
  playerId: string;
  selectedIndex: number;
  correct: boolean;
  responseMs: number;
  basePoints: number;
  timeBonus: number;
  streakBonus: number;
  submittedAt: number;
}

export interface BattleRoom {
  /** Private snapshot of the questions for this match. */
  quizId: string;
  id: string;
  code: string;
  hostId: string;
  status: RoomStatus;
  version: number;
  title: string;
  topic: string;
  difficulty: QuizDifficulty;
  source: QuizSource;
  secondsPerRound: number;
  questions: Question[];
  /** Zero-based. -1 before the match starts. */
  round: number;
  roundStartsAt: number | null;
  roundEndsAt: number | null;
  /** When round_results hands over to the next round or the podium. */
  resultsEndAt: number | null;
  createdAt: number;
  expiresAt: number;
  completedAt: number | null;
  cancelReason: string | null;
  settled: boolean;
  players: BattlePlayer[];
  submissions: BattleSubmission[];
}

export interface BattlePlayerView {
  id: string;
  name: string;
  avatar: string;
  level: number;
  isBot: boolean;
  isHost: boolean;
  isYou: boolean;
  ready: boolean;
  connected: boolean;
  left: boolean;
  score: number;
  streak: number;
  correctCount: number;
  rank: number;
  lockedIn: boolean;
}

export interface RoundResultEntry {
  playerId: string;
  selectedIndex: number | null;
  correct: boolean;
  basePoints: number;
  timeBonus: number;
  streakBonus: number;
  responseMs: number | null;
}

export interface BattleView {
  code: string;
  status: RoomStatus;
  version: number;
  serverNow: number;
  title: string;
  topic: string;
  difficulty: QuizDifficulty;
  source: QuizSource;
  secondsPerRound: number;
  totalRounds: number;
  round: number;
  roundStartsAt: number | null;
  roundEndsAt: number | null;
  resultsEndAt: number | null;
  /** Earliest moment the server state can change by itself. */
  nextTickAt: number | null;
  question: PublicQuestion | null;
  yourAnswer: number | null;
  reveal: {
    correctAnswerIndex: number;
    explanation: string;
    entries: RoundResultEntry[];
  } | null;
  players: BattlePlayerView[];
  youAreHost: boolean;
  joined: boolean;
  hasBots: boolean;
  countsForRanking: boolean;
  cancelReason: string | null;
}
