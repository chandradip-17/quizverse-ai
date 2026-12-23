import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  BattleRoom,
  ConceptMastery,
  Profile,
  Quiz,
  QuizSession,
  UserAchievement,
  XpEvent,
} from "@/types";
import type { LeaderboardRow, ProfilePatch, Store, StreakPatch } from "./store";

/** Only needs `rpc`, which keeps the test double honest and small. */
export type RpcClient = Pick<SupabaseClient, "rpc">;

/** Every call is one Postgres function from supabase/migrations/0002_functions.sql. */
export class SupabaseStore implements Store {
  readonly kind = "supabase" as const;
  constructor(private db: RpcClient) {}

  private async call<T>(fn: string, args: Record<string, unknown>): Promise<T> {
    const { data, error } = await this.db.rpc(fn, args);
    if (error) throw new Error(`${fn} failed: ${error.message}`);
    return data as T;
  }

  getProfile(id: string) {
    return this.call<Profile | null>("qv_get_profile", { p_id: id });
  }
  createProfile(profile: Profile) {
    return this.call<void>("qv_create_profile", { p: profile });
  }
  updateProfile(id: string, patch: ProfilePatch) {
    return this.call<void>("qv_update_profile", { p_id: id, p: patch });
  }
  saveStreak(id: string, streak: StreakPatch) {
    return this.call<void>("qv_save_streak", { p_id: id, p: streak });
  }

  saveQuiz(quiz: Quiz, opts?: { battle?: boolean }) {
    return this.call<void>("qv_save_quiz", { p: quiz, p_battle: opts?.battle ?? false });
  }
  getQuiz(id: string) {
    return this.call<Quiz | null>("qv_get_quiz", { p_id: id });
  }
  setQuizSaved(id: string, ownerId: string, saved: boolean) {
    return this.call<void>("qv_set_quiz_saved", { p_id: id, p_owner: ownerId, p_saved: saved });
  }
  listQuizzes(ownerId: string) {
    return this.call<Quiz[]>("qv_list_quizzes", { p_owner: ownerId });
  }

  getSession(id: string) {
    return this.call<QuizSession | null>("qv_get_session", { p_id: id });
  }
  commitSession(s: QuizSession, expected: number | null, mastery: ConceptMastery[] = []) {
    return this.call<boolean>("qv_commit_session", { p: s, p_expected: expected, p_mastery: mastery });
  }
  listSessions(userId: string, limit: number) {
    return this.call<QuizSession[]>("qv_list_sessions", { p_user: userId, p_limit: limit });
  }
  getMastery(userId: string) {
    return this.call<ConceptMastery[]>("qv_get_mastery", { p_user: userId });
  }

  awardXp(userId: string, events: XpEvent[]) {
    return this.call<number>("qv_award_xp", { p_user: userId, p_events: events });
  }
  listXpEvents(userId: string) {
    return this.call<XpEvent[]>("qv_list_xp", { p_user: userId });
  }
  listAchievements(userId: string) {
    return this.call<UserAchievement[]>("qv_list_achievements", { p_user: userId });
  }
  unlockAchievements(userId: string, ids: string[], now: number) {
    return this.call<string[]>("qv_unlock", { p_user: userId, p_ids: ids, p_now: now });
  }

  leaderboard(kind: "xp" | "battle", since: number | null, limit: number) {
    return this.call<LeaderboardRow[]>("qv_leaderboard", { p_kind: kind, p_since: since, p_limit: limit });
  }

  createRoom(room: BattleRoom) {
    return this.call<boolean>("qv_create_room", { p: room });
  }
  getRoom(code: string) {
    return this.call<BattleRoom | null>("qv_get_room", { p_code: code });
  }
  commitRoom(room: BattleRoom, expected: number) {
    return this.call<boolean>("qv_commit_room", { p: room, p_expected: expected });
  }
  touchPlayer(code: string, playerId: string, now: number) {
    return this.call<void>("qv_touch_player", { p_code: code, p_player: playerId, p_now: now });
  }

  hitRateLimit(key: string, max: number, windowMs: number) {
    return this.call<boolean>("qv_hit_rate_limit", { p_key: key, p_max: max, p_window_ms: windowMs });
  }
  resetUser(userId: string) {
    return this.call<void>("qv_reset_user", { p_user: userId });
  }
}
