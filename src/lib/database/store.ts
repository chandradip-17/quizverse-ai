import type {
  BattleRoom,
  ConceptMastery,
  Profile,
  Quiz,
  QuizSession,
  UserAchievement,
  XpEvent,
} from "@/types";

export type ProfilePatch = Partial<
  Pick<Profile, "displayName" | "avatar" | "preferredTopics" | "learningGoal" | "dailyGoal" | "hasSampleData">
>;
export type StreakPatch = Pick<Profile, "currentStreak" | "bestStreak" | "lastActiveDate">;

export interface LeaderboardRow {
  id: string;
  displayName: string;
  avatar: string;
  xp: number;
  /** XP earned inside the requested window. Equals xp for the all-time board. */
  periodXp: number;
  wins: number;
}

/**
 * Everything the app persists. Two implementations: SupabaseStore (Postgres RPCs)
 * and MemoryStore (local demo). tests/database/store.contract.test.ts runs the
 * same suite against both.
 *
 * `commit*` methods are compare-and-swap on `version`: they return false when
 * someone else wrote first, and the caller reloads and retries.
 */
export interface Store {
  readonly kind: "memory" | "supabase";

  getProfile(id: string): Promise<Profile | null>;
  /** No-op when the profile already exists. */
  createProfile(profile: Profile): Promise<void>;
  updateProfile(id: string, patch: ProfilePatch): Promise<void>;
  saveStreak(id: string, streak: StreakPatch): Promise<void>;

  saveQuiz(quiz: Quiz, opts?: { battle?: boolean }): Promise<void>;
  getQuiz(id: string): Promise<Quiz | null>;
  setQuizSaved(id: string, ownerId: string, saved: boolean): Promise<void>;
  listQuizzes(ownerId: string): Promise<Quiz[]>;

  getSession(id: string): Promise<QuizSession | null>;
  /** expectedVersion null inserts. */
  commitSession(
    session: QuizSession,
    expectedVersion: number | null,
    mastery?: ConceptMastery[],
  ): Promise<boolean>;
  listSessions(userId: string, limit: number): Promise<QuizSession[]>;
  getMastery(userId: string): Promise<ConceptMastery[]>;

  /** Idempotent per (user, key). Returns the XP that was newly granted. */
  awardXp(userId: string, events: XpEvent[]): Promise<number>;
  listXpEvents(userId: string): Promise<XpEvent[]>;
  listAchievements(userId: string): Promise<UserAchievement[]>;
  /** Returns only the ids that were not already unlocked. */
  unlockAchievements(userId: string, ids: string[], now: number): Promise<string[]>;

  leaderboard(kind: "xp" | "battle", since: number | null, limit: number): Promise<LeaderboardRow[]>;

  /** False when the code is already taken. */
  createRoom(room: BattleRoom): Promise<boolean>;
  getRoom(code: string): Promise<BattleRoom | null>;
  commitRoom(room: BattleRoom, expectedVersion: number): Promise<boolean>;
  /** Presence only; does not change `version`. */
  touchPlayer(code: string, playerId: string, now: number): Promise<void>;

  /** True when the call is allowed. */
  hitRateLimit(key: string, max: number, windowMs: number, now: number): Promise<boolean>;
  /** Clears learning history, quizzes and rewards. The profile itself stays. */
  resetUser(userId: string): Promise<void>;
}
